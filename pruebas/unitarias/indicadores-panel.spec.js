import { afterEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick } from 'vue'
import { setActivePinia } from 'pinia'
import { IndicadorSchema, ResumenPanelSchema, validarPeriodoIndicador } from '@/modulos/panel/contratos/indicadores.contratos'
import { indicadoresPanel, crearConfiguracionIndicadores } from '@/modulos/panel/configuraciones/indicadores.configuracion'
import { crearServicioPanel, ServicioPanelNoDisponibleError } from '@/modulos/panel/servicios/panel.servicio'
import { useIndicadoresPanel } from '@/modulos/panel/composables/useIndicadoresPanel'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { crearPiniaPrueba } from '../utilidades/crearPiniaPrueba'
import { confirmarContextoSolicitud, establecerSesionSolicitud, invalidarSesionSolicitud } from '@/servicios/api/gestor-solicitudes'

const periodo = { fechaInicial: '2026-01-01', fechaFinal: '2026-01-31', zonaHoraria: 'America/Mexico_City' }
const indicador = (opciones = {}) => ({ identificador: 'indicador-ventas', valor: '12345678901234567890.1200', tipo: 'monetario', moneda: 'MXN', periodo, disponibilidad: 'disponible', ...opciones })
let alcancePrueba

function crearPanel(servicio, { permisos = [] } = {}) {
  const pinia = crearPiniaPrueba()
  setActivePinia(pinia)
  const sesion = useAlmacenSesion(pinia)
  sesion.$patch({
    usuario: { id: 'usuario-indicadores', permisos, roles: [] },
    sesion: { autenticada: true, contextoEmpresarial: { empresaId: 'empresa-indicadores', sucursalId: 'sucursal-indicadores', moneda: 'MXN' } },
    estado: 'autenticada',
  })
  establecerSesionSolicitud('usuario-indicadores')
  confirmarContextoSolicitud({ empresaId: 'empresa-indicadores', sucursalId: 'sucursal-indicadores' })
  alcancePrueba = effectScope()
  let panel
  alcancePrueba.run(() => { panel = useIndicadoresPanel({ servicio, configuracion: { rutaResumen: '/api/panel/resumen' } }) })
  return { panel, sesion }
}

afterEach(() => {
  alcancePrueba?.stop()
  alcancePrueba = null
  invalidarSesionSolicitud()
  setActivePinia(undefined)
})

describe('contratos y servicio de indicadores del panel', () => {
  it('valida cero y preserva precisión decimal financiera como cadena', () => {
    const cero = IndicadorSchema.parse(indicador({ valor: '0.00' }))
    expect(cero.valor).toBe('0.00')
    expect(IndicadorSchema.parse(indicador()).valor).toBe('12345678901234567890.1200')
    expect(IndicadorSchema.parse(indicador({ valor: null, disponibilidad: 'noDisponible' })).valor).toBeNull()
  })

  it('rechaza importes monetarios sin moneda, valores contradictorios y fechas calendario inválidas', () => {
    expect(IndicadorSchema.safeParse(indicador({ moneda: null })).success).toBe(false)
    expect(IndicadorSchema.safeParse(indicador({ valor: 0, disponibilidad: 'noDisponible' })).success).toBe(false)
    expect(validarPeriodoIndicador({ ...periodo, fechaInicial: '2026-02-30' }).success).toBe(false)
    expect(validarPeriodoIndicador({ ...periodo, fechaInicial: '2026-02-01', fechaFinal: '2026-01-01' }).success).toBe(false)
  })

  it('acepta respuesta parcial y detecta indicadores duplicados', () => {
    const respuesta = { indicadores: [indicador()], parcial: true, erroresPorSeccion: { graficos: { disponibilidad: 'noDisponible' } } }
    expect(ResumenPanelSchema.safeParse(respuesta).success).toBe(true)
    expect(ResumenPanelSchema.safeParse({ indicadores: [indicador(), indicador()] }).success).toBe(false)
  })

  it('relaciona los seis indicadores con widgets existentes sin inventar permisos', () => {
    expect(indicadoresPanel.map(({ identificador }) => identificador)).toEqual([
      'indicador-ventas', 'indicador-compras', 'indicador-clientes', 'indicador-inventario',
      'indicador-cuentas-por-cobrar', 'indicador-cuentas-por-pagar',
    ])
    expect(indicadoresPanel.every(({ requisitosAutorizacion }) => requisitosAutorizacion === null)).toBe(true)
  })

  it('no ejecuta tráfico al importar; valida ruta configurable y consulta un resumen consolidado', async () => {
    const solicitar = vi.fn().mockResolvedValue({ data: { indicadores: [indicador()] } })
    const servicio = crearServicioPanel({ configuracion: crearConfiguracionIndicadores({ VITE_API_PANEL_RESUMEN: '/api/panel/resumen' }), solicitar })
    expect(solicitar).not.toHaveBeenCalled()
    await expect(servicio.consultarResumenPanel({ identificadores: ['indicador-ventas'], periodo, signal: new AbortController().signal }))
      .resolves.toMatchObject({ indicadores: [{ valor: '12345678901234567890.1200' }] })
    expect(solicitar).toHaveBeenCalledTimes(1)
    expect(solicitar.mock.calls[0][0]).toBe('/api/panel/resumen')
    expect(solicitar.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal)
    await servicio.consultarResumenPanel({ identificadores: ['indicador-ventas'], graficoIds: ['grafico-resumen-ventas'], resumenesSolicitados: ['ventas', 'finanzas'] })
    expect(solicitar.mock.calls[1][1].params.graficos).toBe('grafico-resumen-ventas')
    expect(solicitar.mock.calls[1][1].params.resumenes).toBe('ventas,finanzas')
  })

  it('falla de forma controlada si falta ruta y prohíbe fallback HTTP en demostración', async () => {
    const solicitar = vi.fn()
    const servicio = crearServicioPanel({ configuracion: crearConfiguracionIndicadores({}), solicitar })
    await expect(servicio.consultarResumenPanel()).rejects.toBeInstanceOf(ServicioPanelNoDisponibleError)
    const local = crearServicioPanel({ configuracion: {}, solicitar })
    await expect(local.consultarResumenPanel({ demostracion: true })).rejects.toBeInstanceOf(ServicioPanelNoDisponibleError)
    expect(solicitar).not.toHaveBeenCalled()
  })

  it('usa exclusivamente adaptador local para demostración y valida su respuesta', async () => {
    const solicitar = vi.fn()
    const adaptadorDemostracion = vi.fn().mockResolvedValue({ indicadores: [indicador({ metadatos: { empresaId: 'demo' } })] })
    const servicio = crearServicioPanel({ configuracion: {}, solicitar })
    await servicio.consultarResumenPanel({ demostracion: true, adaptadorDemostracion, identificadores: ['indicador-ventas'] })
    expect(adaptadorDemostracion).toHaveBeenCalledTimes(1)
    expect(solicitar).not.toHaveBeenCalled()
    await expect(servicio.consultarResumenPanel({ demostracion: true, adaptadorDemostracion: async () => ({ indicadores: [{ valor: 'malo' }] }) }))
      .rejects.toMatchObject({ name: 'ContratoIndicadoresInvalidoError' })
  })

  it('consulta una sola respuesta para el contexto confirmado y expone los datos reactivos', async () => {
    const respuesta = { indicadores: [indicador()], metadatos: { empresaId: 'empresa-indicadores', sucursalId: 'sucursal-indicadores' } }
    const consultarResumenPanel = vi.fn().mockResolvedValue(respuesta)
    const { panel } = crearPanel({ consultarResumenPanel }, { permisos: ['crm.consultar'] })
    await panel.consultar(periodo)
    expect(consultarResumenPanel).toHaveBeenCalledTimes(1)
    expect(consultarResumenPanel.mock.calls[0][0].identificadores).toHaveLength(6)
    expect(consultarResumenPanel.mock.calls[0][0].graficoIds).toHaveLength(3)
    expect(consultarResumenPanel.mock.calls[0][0].resumenesSolicitados).toEqual([
      'crm', 'ventas', 'inventario', 'compras', 'finanzas', 'facturacion', 'recursos-humanos', 'proyectos',
    ])
    expect(panel.obtenerIndicador('indicador-ventas').valor).toBe('12345678901234567890.1200')
    expect(panel.contextoConsultado.value).toEqual({ empresaId: 'empresa-indicadores', sucursalId: 'sucursal-indicadores' })
  })

  it('descarta series de gráficos que no se solicitaron con autorización', async () => {
    const consultarResumenPanel = vi.fn().mockResolvedValue({
      indicadores: [],
      series: [
        { graficoId: 'grafico-resumen-ventas', identificador: 'serie-permitida' },
        { graficoId: 'grafico-ajeno', identificador: 'serie-no-solicitada' },
      ],
      metadatos: { empresaId: 'empresa-indicadores', sucursalId: 'sucursal-indicadores' },
    })
    const { panel } = crearPanel({ consultarResumenPanel })
    await panel.consultar(periodo)
    expect(panel.series.value.map(({ identificador }) => identificador)).toEqual(['serie-permitida'])
  })

  it('filtra resúmenes no solicitados sin iniciar consultas adicionales', async () => {
    const consultarResumenPanel = vi.fn().mockResolvedValue({
      indicadores: [],
      resumenes: [
        { identificador: 'ventas', datos: { estado: 'disponible' } },
        { identificador: 'modulo-no-solicitado', datos: { privado: true } },
      ],
      metadatos: { empresaId: 'empresa-indicadores', sucursalId: 'sucursal-indicadores' },
    })
    const { panel } = crearPanel({ consultarResumenPanel })
    await panel.consultar(periodo)
    expect(consultarResumenPanel).toHaveBeenCalledTimes(1)
    expect(panel.respuestaPanel.value.resumenes).toEqual([{ identificador: 'ventas', datos: { estado: 'disponible' } }])
  })

  it('descarta respuestas asociadas a otra empresa', async () => {
    const consultarResumenPanel = vi.fn().mockResolvedValue({
      indicadores: [indicador({ metadatos: { empresaId: 'otra-empresa' } })],
    })
    const { panel } = crearPanel({ consultarResumenPanel })
    await panel.consultar()
    expect(panel.indicadores.value).toEqual([])
    expect(panel.error.value).toMatchObject({ tipo: 'contrato', claveMensaje: 'panel.errores.respuestaInvalida' })
  })

  it('descarta la respuesta tardía de un periodo sustituido por una aplicación más reciente', async () => {
    const periodoAnterior = { fechaInicial: '2026-01-01', fechaFinal: '2026-01-31', zonaHoraria: 'America/Mexico_City' }
    const periodoActual = { fechaInicial: '2026-02-01', fechaFinal: '2026-02-28', zonaHoraria: 'America/Mexico_City' }
    const respuestas = []
    const consultarResumenPanel = vi.fn(() => new Promise((resolver) => respuestas.push(resolver)))
    const { panel } = crearPanel({ consultarResumenPanel })
    const solicitudAnterior = panel.consultar(periodoAnterior)
    const solicitudActual = panel.consultar(periodoActual)
    expect(consultarResumenPanel).toHaveBeenCalledTimes(2)
    respuestas[0]({ indicadores: [indicador({ valor: '10', periodo: periodoAnterior })], periodo: periodoAnterior })
    respuestas[1]({ indicadores: [indicador({ valor: '20', periodo: periodoActual })], periodo: periodoActual })
    await Promise.all([solicitudAnterior, solicitudActual])
    expect(panel.obtenerIndicador('indicador-ventas').valor).toBe('20')
    expect(panel.periodoConsultado.value).toMatchObject(periodoActual)
  })

  it('rechaza respuestas cuyo resumen pertenece a otro periodo', async () => {
    const periodoSolicitado = { fechaInicial: '2026-02-01', fechaFinal: '2026-02-28', zonaHoraria: 'America/Mexico_City' }
    const periodoDevuelto = { fechaInicial: '2026-01-01', fechaFinal: '2026-01-31', zonaHoraria: 'America/Mexico_City' }
    const consultarResumenPanel = vi.fn().mockResolvedValue({ indicadores: [indicador()], periodo: periodoDevuelto })
    const { panel } = crearPanel({ consultarResumenPanel })
    await panel.consultar(periodoSolicitado)
    expect(panel.indicadores.value).toEqual([])
    expect(panel.error.value).toMatchObject({ tipo: 'contrato', claveMensaje: 'panel.errores.respuestaInvalida' })
  })

  it('cancela el ámbito de datos y elimina los indicadores al cambiar el contexto', async () => {
    let resolver
    const consultarResumenPanel = vi.fn(() => new Promise((resolve) => { resolver = resolve }))
    const { panel, sesion } = crearPanel({ consultarResumenPanel })
    const pendiente = panel.consultar()
    sesion.$patch({ sesion: { autenticada: true, contextoEmpresarial: { empresaId: 'empresa-nueva', sucursalId: 'sucursal-nueva', moneda: 'MXN' } } })
    confirmarContextoSolicitud({ empresaId: 'empresa-nueva', sucursalId: 'sucursal-nueva' })
    await nextTick()
    resolver({ indicadores: [indicador({ metadatos: { empresaId: 'empresa-indicadores', sucursalId: 'sucursal-indicadores' } })] })
    await pendiente
    expect(panel.indicadores.value).toEqual([])
    expect(panel.contextoConsultado.value).toBeNull()
  })
})
