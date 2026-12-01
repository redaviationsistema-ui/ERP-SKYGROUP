// @vitest-environment jsdom
import { createPinia } from 'pinia'
import { afterEach, expect, it, vi } from 'vitest'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { contextoDemostracion, identidadDemostracion as actor } from '@/desarrollo/demostracion.configuracion'
import { permisosDemostracion } from '@/desarrollo/demostracion.permisos'
import { asignacionesCotizacionDemostracionAdaptador as asignaciones } from '@/desarrollo/crm/asignaciones-cotizacion.adaptador'
import { cotizacionesCrmDemostracionAdaptador as cotizaciones } from '@/desarrollo/crm/cotizaciones-crm.adaptador'
import {
  actividadesDemostracionAdaptador as actividades, llamadasDemostracionAdaptador as llamadas,
  seguimientosDemostracionAdaptador as seguimientos, tareasDemostracionAdaptador as tareas,
} from '@/desarrollo/crm/clientes-contactos.adaptador'
import { consultarDashboardCrm } from '@/modulos/crm/servicios/dashboard-crm.servicio'
import { consultarReporteCrm } from '@/modulos/crm/servicios/reportes-crm.servicio'
import { PERMISOS_COTIZACIONES } from '@/modulos/crm/configuraciones/cotizaciones-crm.configuracion'
import { PERMISOS_LLAMADAS_COTIZACION } from '@/modulos/crm/configuraciones/llamadas.configuracion'
import { PERMISO_REPORTES_ESPECIALIZADOS_CRM, REPORTES_CRM } from '@/modulos/crm/configuraciones/reportes-crm.configuracion'
import { rutaCrm } from '@/modulos/crm/rutas'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.useRealTimers()
})

function iniciarSesionLocal(permisos = permisosDemostracion, contextoEmpresarial = contextoDemostracion) {
  vi.stubEnv('VITE_MODO_DEMOSTRACION', 'true')
  const sesion = useAlmacenSesion(createPinia())
  sesion.estado = 'autenticada'
  sesion.modoDemostracionActivo = true
  sesion.sesion = { autenticada: true, contextoEmpresarial }
  sesion.usuario = { ...actor, roles: ['Administrador de demostración'], permisos }
  return sesion
}

const fecha = '2026-11-30T18:00:00Z'
const noviembre = { fechaInicial: '2026-11-01', fechaFinal: '2026-11-30' }
const indicador = (datos, id) => datos.indicadores.find(({ identificador }) => id === identificador)
const distribucion = (datos, id) => datos.distribuciones.find((fila) => fila.id === id).elementos

it('resuelve las cuatro vistas especializadas con carga diferida y permiso agregado', () => {
  for (const reporte of REPORTES_CRM.filter(({ requisitos }) => requisitos)) {
    const ruta = rutaCrm.children.find(({ name }) => name === reporte.ruta)
    expect(ruta.component).toBeTypeOf('function')
    expect(ruta.path).toBe(`reportes/${reporte.id}`)
    expect(ruta.meta.requisitosAutorizacion).toMatchObject({ alcanceEmpresarial: 'sucursal', permisos: expect.arrayContaining([PERMISO_REPORTES_ESPECIALIZADOS_CRM]) })
  }
  expect(REPORTES_CRM.filter(({ requisitos }) => requisitos)).toHaveLength(4)
})

it('filtra y ordena antes de paginar y distingue el periodo de recepción de las cotizaciones actuales', async () => {
  iniciarSesionLocal()
  const filtros = { ...noviembre, canal: 'web', lineaNegocioId: 'demo-linea-negocio-1' }
  const dashboard = await consultarDashboardCrm(filtros)
  expect(indicador(dashboard, 'solicitudesRecibidas').valor).toBe(1)
  expect(indicador(dashboard, 'solicitudesAtendidas').valor).toBe(0)
  expect(distribucion(dashboard, 'solicitudesLinea')).toEqual([{ id: 'demo-linea-negocio-1', nombre: 'Renta de aviones', cantidad: 1 }])
  const pagina = await consultarReporteCrm('solicitudes-comerciales', { filtros })
  expect(pagina).toMatchObject({ total: 1, resumen: { total: 1 }, registros: [{ canal: 'web' }] })
  const cotizaciones = await consultarReporteCrm('cotizaciones', { filtros: { fechaFinal: '2026-01-01' }, orden: 'folio', direccion: 'desc', porPagina: 1, pagina: 2 })
  expect(cotizaciones).toMatchObject({ total: 2, pagina: 2, resumen: { total: 2 }, registros: [{ folio: 'COT-LOCAL-801', moneda: null, estadoOriginal: 'validated' }] })
  const resultado = await consultarReporteCrm('cotizaciones', { busqueda: '802', pagina: 2 })
  expect(resultado).toMatchObject({ total: 1, pagina: 1, registros: [{ folio: 'COT-LOCAL-802' }] })
  const porLinea = await consultarReporteCrm('lineas-negocio', { filtros: noviembre })
  expect(porLinea.registros).toEqual(expect.arrayContaining([expect.objectContaining({ id: '__sin_linea__', cotizaciones: 2 })]))
})

it('incluye operaciones vinculadas una sola vez y reasigna la distribución sin modificar autoría', async () => {
  iniciarSesionLocal()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(fecha))
  const contexto = {
    ...contextoDemostracion, usuarioId: actor.id, actorLlamada: actor,
    accesoLlamadasCotizacion: { consultar: true, vincular: true, todas: true },
    accesoCompromisosCotizacion: { consultar: true, vincular: true, todas: true, llamada: true, todasLlamadas: true, directorio: true },
  }
  const antes = await consultarDashboardCrm()
  const cotizacionId = 'cotizacion-local-801'
  await cotizaciones.vincular(contexto, cotizacionId, { lineaNegocioId: 'demo-linea-negocio-1' })
  const { datos: asignacion } = await asignaciones.guardar(contexto, cotizacionId, { ejecutivoId: actor.id }, { actor })
  const { datos: llamada } = await llamadas.crear(contexto, { cotizacionId, claveProgramacion: crypto.randomUUID(), asunto: 'Llamada para analítica', direccion: 'saliente', fechaHoraProgramada: fecha, cliente: 'demo-cliente-1' })
  await llamadas.iniciar(contexto, llamada.id)
  vi.setSystemTime(new Date('2026-11-30T18:04:00Z'))
  await llamadas.finalizar(contexto, llamada.id)
  const entrada = () => ({ cotizacionId, claveCreacion: crypto.randomUUID() })
  const { datos: seguimiento } = await seguimientos.crear(contexto, { ...entrada(), asunto: 'Seguimiento para analítica', tipo: 'llamada', prioridad: 'normal', llamada: llamada.id, fechaHoraProgramada: fecha, responsableComercial: actor.id })
  const { datos: tarea } = await tareas.crear(contexto, { ...entrada(), titulo: 'Tarea para analítica', tipo: 'llamada', prioridad: 'normal', llamada: llamada.id })
  const { datos: actividad } = await actividades.crear(contexto, { ...entrada(), asunto: 'Actividad para analítica', tipo: 'nota', fechaHora: fecha })
  const durante = await consultarDashboardCrm()
  for (const [recurso, fila, kpi] of [
    ['llamadas', llamada, 'llamadasCompletadas'], ['seguimientos', seguimiento, 'seguimientosPendientes'],
    ['tareas', tarea, 'tareasPendientes'], ['actividades', actividad, 'actividadesRegistradas'],
  ]) {
    expect(durante.registros[recurso].filter(({ id }) => id === fila.id)).toHaveLength(1)
    expect(indicador(durante, kpi).valor).toBe(indicador(antes, kpi).valor + 1)
  }
  expect(distribucion(durante, 'cotizacionesLinea')).toEqual(expect.arrayContaining([expect.objectContaining({ id: 'demo-linea-negocio-1', cantidad: 1 })]))
  expect(distribucion(durante, 'cotizacionesEjecutivo')).toEqual(expect.arrayContaining([expect.objectContaining({ id: actor.id, cantidad: 1 })]))
  const nuevoId = 'ejecutivo-cotizacion-local-2'
  await asignaciones.guardar(contexto, cotizacionId, { ejecutivoId: nuevoId, asignacionEsperadaId: asignacion.id, motivo: 'Reasignación confirmada' }, { actor, reasignar: true })
  const despues = await consultarDashboardCrm()
  expect(indicador(despues, 'cotizacionesAutorizadas').valor).toBe(2)
  expect(indicador(despues, 'cotizacionesAsignadas').valor).toBe(1)
  expect(distribucion(despues, 'cotizacionesEjecutivo').map(({ id }) => id)).not.toContain(actor.id)
  expect(distribucion(despues, 'cotizacionesEjecutivo')).toEqual(expect.arrayContaining([expect.objectContaining({ id: nuevoId, cantidad: 1 })]))
  expect(distribucion(despues, 'cargaEjecutivo')).toEqual(distribucion(durante, 'cargaEjecutivo'))
  expect(despues.registros.seguimientos.find(({ id }) => id === seguimiento.id)).toMatchObject({ autorRegistro: { id: actor.id }, responsableComercial: { id: actor.id } })
  expect((await consultarReporteCrm('llamadas', { filtros: noviembre })).registros).toEqual(expect.arrayContaining([expect.objectContaining({ id: llamada.id, folioCotizacion: 'COT-LOCAL-801' })]))
  expect((await consultarReporteCrm('asignaciones', { filtros: { responsable: nuevoId } })).total).toBe(1)
})

it('deniega agregados por permiso de ficha y protege la cobertura de las operaciones vinculadas', async () => {
  const sesion = iniciarSesionLocal(['crm.consultar', PERMISOS_COTIZACIONES.consultar])
  const datos = await consultarDashboardCrm()
  expect(indicador(datos, 'cotizacionesAutorizadas')).toMatchObject({ valor: null, disponibilidad: 'noAutorizado' })
  expect(datos.parcial).toBe(true)
  await expect(consultarReporteCrm('cotizaciones')).rejects.toMatchObject({ api: { estado: 403 } })
  sesion.usuario = { ...sesion.usuario, permisos: permisosDemostracion.filter((permiso) => permiso !== PERMISOS_LLAMADAS_COTIZACION.consultarTodas) }
  expect((await consultarReporteCrm('llamadas')).parcial).toBe(true)
  expect((await consultarDashboardCrm()).registros.llamadas.every(({ cotizacion }) => !cotizacion)).toBe(true)
})

it('aplica la sucursal y deniega filtros por ejecutivos ajenos', async () => {
  iniciarSesionLocal()
  await expect(consultarDashboardCrm({ responsable: 'ejecutivo-cotizacion-local-ajeno' })).rejects.toMatchObject({ api: { estado: 403 } })
  iniciarSesionLocal(permisosDemostracion, { ...contextoDemostracion, sucursalId: 'otra-sucursal' })
  const datos = await consultarDashboardCrm()
  expect(datos.registros.cotizaciones).toEqual([])
  expect(datos.registros.tareas).toEqual([])
  expect(datos.opciones.ejecutivos).toEqual([])
  expect(indicador(datos, 'solicitudesRecibidas').valor).toBe(0)
  expect(indicador(datos, 'clientesActivos')).toMatchObject({ valor: null, disponibilidad: 'noDisponible' })
})
