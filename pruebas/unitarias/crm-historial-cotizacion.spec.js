// @vitest-environment jsdom
import { createPinia, setActivePinia } from 'pinia'
import { expect, it, vi } from 'vitest'
import enrutador from '@/rutas'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { servicioHistorialComercial as historial } from '@/modulos/crm/servicios/historial-comercial.servicio'
import { PERMISO_HISTORIAL_COTIZACION } from '@/modulos/crm/configuraciones/historial-comercial.configuracion'
import { PERMISOS_LLAMADAS_COTIZACION as L } from '@/modulos/crm/configuraciones/llamadas.configuracion'
import { PERMISOS_COMPROMISOS_COTIZACION as C, PERMISO_TODOS_COMPROMISOS } from '@/modulos/crm/configuraciones/compromisos-cotizacion.configuracion'
import { PERMISOS_ASIGNACIONES_COTIZACION as A } from '@/modulos/crm/configuraciones/asignaciones-cotizacion.configuracion'
import { contextoDemostracion, identidadDemostracion as actor } from '@/desarrollo/demostracion.configuracion'
import { cotizacionesCrmDemostracionAdaptador as cotizaciones } from '@/desarrollo/crm/cotizaciones-crm.adaptador'
import { asignacionesCotizacionDemostracionAdaptador as asignaciones } from '@/desarrollo/crm/asignaciones-cotizacion.adaptador'
import { llamadasDemostracionAdaptador as llamadas, seguimientosDemostracionAdaptador as seguimientos, tareasDemostracionAdaptador as tareas, actividadesDemostracionAdaptador as actividades } from '@/desarrollo/crm/clientes-contactos.adaptador'

const id = 'cotizacion-local-801'
const segundo = { id: 'ejecutivo-cotizacion-local-2', nombre: 'Ejecutivo de prueba' }
const contexto = {
  ...contextoDemostracion, usuarioId: actor.id, actorLlamada: actor,
  accesoLlamadasCotizacion: { consultar: true, vincular: true, todas: true },
  accesoCompromisosCotizacion: { consultar: true, vincular: true, todas: true },
}
const permisos = [
  'crm.consultar', 'crm.cotizaciones.consultar', PERMISO_HISTORIAL_COTIZACION,
  L.consultar, L.consultarTodas, A.historial, A.ejecutivos, PERMISO_TODOS_COMPROMISOS,
  C.seguimientos.consultar, C.tareas.consultar, C.actividades.consultar,
]
const consultar = (filtros) => historial.consultarPorEntidad('cotizaciones', id, filtros)

it('resuelve la ruta contextual diferida con permisos de lectura y sucursal', () => {
  const ruta = enrutador.resolve('/crm/cotizaciones/cotizacion-local-801/historial')
  expect(ruta.name).toBe('crm-cotizacion-historial')
  expect(ruta.meta.requisitosAutorizacion).toMatchObject({ permisos: expect.arrayContaining([PERMISO_HISTORIAL_COTIZACION]), alcanceEmpresarial: 'sucursal' })
  expect(ruta.matched.at(-1).components.default).toBeTypeOf('function')
})

it('integra las fuentes confirmadas, conserva autor y aplica permisos antes de filtrar y paginar', async () => {
  vi.stubEnv('VITE_MODO_DEMOSTRACION', 'true')
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-30T18:00:00Z'))
  const sesion = useAlmacenSesion(createPinia())
  try {
    sesion.estado = 'autenticada'
    sesion.modoDemostracionActivo = true
    sesion.sesion = { autenticada: true, contextoEmpresarial: contextoDemostracion }
    sesion.usuario = { ...actor, roles: ['Administrador de demostración'], permisos }

    const vinculo = { clienteId: 'demo-cliente-1', prospectoId: 'demo-prospecto-1', oportunidadId: 'demo-oportunidad-1' }
    await cotizaciones.vincular(contexto, id, vinculo)
    await cotizaciones.vincular(contexto, id, vinculo)
    await expect(cotizaciones.vincular(contexto, id, { clienteId: 'demo-cliente-2' })).rejects.toMatchObject({ api: { estado: 409 } })
    const { datos: asignacion } = await asignaciones.guardar(contexto, id, { ejecutivoId: actor.id }, { actor })
    const alta = { cotizacionId: id, claveProgramacion: crypto.randomUUID(), asunto: 'Llamada CRM de prueba', direccion: 'saliente', fechaHoraProgramada: '2026-11-30T18:00:00Z' }
    const { datos: llamada } = await llamadas.crear(contexto, alta)
    await expect(llamadas.crear(contexto, alta)).rejects.toMatchObject({ api: { estado: 409 } })
    await llamadas.iniciar(contexto, llamada.id)
    await llamadas.finalizar(contexto, llamada.id)
    await expect(llamadas.cancelar(contexto, llamada.id)).rejects.toMatchObject({ api: { estado: 422 } })
    const entrada = () => ({ cotizacionId: id, claveCreacion: crypto.randomUUID() })
    const { datos: seguimiento } = await seguimientos.crear(contexto, { ...entrada(), asunto: 'Seguimiento CRM de prueba', prioridad: 'normal', tipo: 'llamada', fechaHoraProgramada: '2026-11-30T18:00:00Z' })
    await seguimientos.completar(contexto, seguimiento.id)
    const { datos: tarea } = await tareas.crear(contexto, { ...entrada(), titulo: 'Tarea CRM de prueba', tipo: 'otro', prioridad: 'normal' })
    await tareas.iniciar(contexto, tarea.id)
    await actividades.crear(contexto, { ...entrada(), asunto: 'Actividad CRM de prueba', tipo: 'nota', fechaHora: '2026-11-30T18:00:00Z' })
    await asignaciones.guardar(contexto, id, { asignacionEsperadaId: asignacion.id, ejecutivoId: segundo.id, motivo: 'Cambio de cartera' }, { reasignar: true, actor })
    // Leer como otro usuario confirmado demuestra que el historial se conserva por sucursal.
    sesion.usuario = { ...segundo, roles: ['Administrador de demostración'], permisos }
    const pagina = await consultar({ desde: '2026-11-30', hasta: '2026-11-30', folio: 'COT-LOCAL-801', per_page: 2 })
    expect(pagina.paginacion).toMatchObject({ total: 11, tieneSiguiente: true })
    expect(pagina.datos[0]).toMatchObject({ tipo: 'cotizacionReasignada', autor: { id: actor.id }, motivo: 'Cambio de cartera', responsable: { id: segundo.id }, responsableAnterior: { id: actor.id } })
    const segunda = await consultar({ per_page: 2, page: 2 })
    expect(segunda.datos.every(({ id }) => !pagina.datos.some((evento) => evento.id === id))).toBe(true)
    expect((await consultar({ tipo: 'cotizacionVinculada' })).datos).toHaveLength(1)
    expect((await consultar({ tipo: 'llamadaCancelada' })).datos).toEqual([])
    expect((await consultar({ folio: 'Llamada CRM de prueba' })).datos).toEqual([])
    expect((await consultar({ responsableId: segundo.id })).datos).toHaveLength(1)
    expect((await historial.consultarPorEntidad('clientes', 'demo-cliente-1', { tipo: 'cotizacionVinculada' })).datos).toHaveLength(1)
    const { datos: [eventoLlamada] } = await consultar({ tipo: 'llamadaFinalizada' })
    expect(eventoLlamada).toMatchObject({ autor: { id: actor.id }, estadoAnterior: 'enCurso', estadoPosterior: 'completada' })
    await expect(historial.consultar(eventoLlamada.id)).resolves.toMatchObject({ recursoNavegable: true })
    sesion.usuario = { ...sesion.usuario, permisos: permisos.filter((permiso) => permiso !== L.consultar && permiso !== A.historial) }
    expect((await consultar({ tipo: 'llamadaFinalizada' })).paginacion.total).toBe(0)
    expect((await consultar({ tipo: 'cotizacionReasignada' })).paginacion.total).toBe(0)
    await expect(historial.consultar(eventoLlamada.id)).rejects.toMatchObject({ api: { estado: 404 } })
    sesion.usuario = { ...sesion.usuario, permisos: permisos.filter((permiso) => permiso !== PERMISO_HISTORIAL_COTIZACION) }
    await expect(consultar()).rejects.toMatchObject({ api: { estado: 403 } })
    expect((await historial.listar({ search: 'COT-LOCAL-801' })).datos).toEqual([])
    sesion.usuario = { ...sesion.usuario, permisos }
    sesion.sesion = { autenticada: true, contextoEmpresarial: { ...contextoDemostracion, sucursalId: 'otra-sucursal' } }
    await expect(consultar()).rejects.toMatchObject({ api: { estado: 404 } })
    expect((await historial.listar({ search: 'COT-LOCAL-801' })).datos).toEqual([])
  } finally {
    vi.useRealTimers()
    vi.unstubAllEnvs()
    setActivePinia(undefined)
  }
})
