// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import enrutador from '@/rutas'
import { servicioHistorialComercial } from '@/modulos/crm/servicios/historial-comercial.servicio'
import { EventoComercialSchema, FiltrosHistorialComercialSchema } from '@/modulos/crm/contratos/historial-comercial.contratos'
import { actividadesDemostracionAdaptador } from '@/desarrollo/crm/clientes-contactos.adaptador'
import { historialComercialDemostracionAdaptador, registrarEventoComercial } from '@/desarrollo/crm/historial-comercial.demostracion'

const contexto = Object.freeze({ empresaId: 'demo:empresa-sky-group', sucursalId: 'demo:sucursal-oficina-central', zonaHoraria: 'America/Mexico_City', usuarioId: 'demo:usuario-pruebas-historial' })

describe('historial comercial y trazabilidad CRM', () => {
  it('registra tres vistas independientes con rutas estables y lazy loading', () => {
    const rutas = [
      ['/crm/historial', 'crm-historial'],
      ['/crm/historial/demo-evento-1', 'crm-historial-evento'],
      ['/crm/historial/entidad/clientes/demo-cliente-1', 'crm-historial-entidad'],
    ]
    for (const [path, name] of rutas) {
      const ruta = enrutador.resolve(path)
      expect(ruta.name).toBe(name)
      expect(ruta.meta.estadoImplementacion).toBe('desarrollo')
      expect(typeof ruta.matched.at(-1).components.default).toBe('function')
    }
  })

  it('valida eventos confirmados, recursos permitidos y metadatos con lista permitida', () => {
    const evento = { id: 'evento-1', tipo: 'registroCreado', recurso: 'clientes', registroId: 'cliente-1', titulo: 'Cliente registrado', fechaHora: '2026-11-29T16:00:00.000Z', contextoEmpresaId: contexto.empresaId, confirmado: true }
    expect(EventoComercialSchema.safeParse(evento).success).toBe(true)
    expect(EventoComercialSchema.safeParse({ ...evento, confirmado: false }).success).toBe(false)
    expect(EventoComercialSchema.safeParse({ ...evento, recurso: 'sesion' }).success).toBe(false)
    expect(EventoComercialSchema.safeParse({ ...evento, metadatos: { token: 'secreto' } }).success).toBe(false)
    expect(FiltrosHistorialComercialSchema.safeParse({ desde: '2026-12-01', hasta: '2026-11-01' }).success).toBe(false)
  })

  it('agrupa eventos por contexto, ordena desempates, filtra entidad y pagina', () => {
    registrarEventoComercial(contexto, { tipo: 'registroCreado', recurso: 'clientes', registroId: 'cliente-historial-1', titulo: 'Evento uno', fechaHora: '2026-11-29T12:00:00.000Z', relaciones: [{ tipo: 'empresas', id: 'empresa-historial-1', nombre: 'Empresa de prueba' }] })
    registrarEventoComercial(contexto, { tipo: 'registroActualizado', recurso: 'clientes', registroId: 'cliente-historial-2', titulo: 'Evento dos', fechaHora: '2026-11-29T12:00:00.000Z' })
    const listado = historialComercialDemostracionAdaptador.listar(contexto, { per_page: 1 })
    expect(listado.datos).toHaveLength(1)
    expect(listado.paginacion.total).toBeGreaterThanOrEqual(5)
    const entidad = historialComercialDemostracionAdaptador.consultarPorEntidad(contexto, 'empresas', 'empresa-historial-1', { per_page: 10 })
    expect(entidad.datos.map(({ id }) => id)).toContain('clientes-cliente-historial-1-1')
    expect(listado.datos[0].id).toBe('clientes-cliente-historial-2-2')
    const otroUsuario = { ...contexto, usuarioId: 'demo:otro-usuario' }
    expect(historialComercialDemostracionAdaptador.listar(otroUsuario).datos.map(({ titulo }) => titulo)).not.toContain('Evento uno')
  })

  it('registra actividad solo tras creación exitosa y no añade eventos si la escritura falla', async () => {
    const antes = historialComercialDemostracionAdaptador.listar(contexto, { per_page: 50 }).paginacion.total
    await expect(actividadesDemostracionAdaptador.crear(contexto, { tipo: 'invalido', asunto: '' })).rejects.toThrow()
    expect(historialComercialDemostracionAdaptador.listar(contexto, { per_page: 50 }).paginacion.total).toBe(antes)
    await actividadesDemostracionAdaptador.crear(contexto, { tipo: 'nota', asunto: 'Actividad confirmada para historial', fechaHora: '2026-11-29T18:00:00.000Z', estado: 'registrada' })
    const historial = historialComercialDemostracionAdaptador.listar(contexto, { search: 'Actividad confirmada para historial', per_page: 10 })
    expect(historial.datos).toHaveLength(1)
    expect(historial.datos[0]).toMatchObject({ tipo: 'actividadRegistrada', recurso: 'actividades', confirmado: true })
  })

  it('no inventa servicio productivo, no expone mutaciones y rechaza referencias inválidas', async () => {
    expect(servicioHistorialComercial.disponible).toBe(false)
    expect(servicioHistorialComercial.eliminar).toBeUndefined()
    await expect(servicioHistorialComercial.listar()).rejects.toMatchObject({ name: 'ErrorServicioCrmNoDisponible' })
    await expect(servicioHistorialComercial.consultar('id inválido')).rejects.toThrow(/Identificador/)
    await expect(servicioHistorialComercial.consultarPorEntidad('usuarios', '1')).rejects.toThrow(/Referencia/)
    expect(() => historialComercialDemostracionAdaptador.consultar(contexto, 'no-existe')).toThrow()
  })
})
