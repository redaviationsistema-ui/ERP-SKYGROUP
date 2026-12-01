// @vitest-environment jsdom
import { expect, it } from 'vitest'
import enrutador from '@/rutas'
import { contextoDemostracion, identidadDemostracion as actor } from '@/desarrollo/demostracion.configuracion'
import { seguimientosDemostracionAdaptador as seguimientos, tareasDemostracionAdaptador as tareas, llamadasDemostracionAdaptador as llamadas } from '@/desarrollo/crm/clientes-contactos.adaptador'
import { asignacionesCotizacionDemostracionAdaptador as asignaciones } from '@/desarrollo/crm/asignaciones-cotizacion.adaptador'

const cotizacionId = 'cotizacion-local-801'
const contexto = {
  ...contextoDemostracion, usuarioId: actor.id, actorLlamada: actor,
  accesoCompromisosCotizacion: { consultar: true, vincular: true, todas: true, llamada: true, todasLlamadas: true, directorio: true },
  accesoLlamadasCotizacion: { consultar: true, vincular: true, todas: true },
}
const entrada = () => ({ cotizacionId, claveCreacion: crypto.randomUUID() })
const seguimiento = () => ({ ...entrada(), asunto: 'Seguimiento contextual', tipo: 'whatsapp', prioridad: 'normal', fechaHoraProgramada: '2026-11-29T14:00:00Z' })

it('expone ambas rutas contextuales diferidas con permiso específico', () => {
  for (const recurso of ['seguimientos', 'tareas']) {
    const destino = enrutador.resolve(`/crm/cotizaciones/cotizacion-local-801/${recurso}`)
    expect(destino.name).toBe(`crm-cotizacion-${recurso}`)
    expect(destino.meta.requisitosAutorizacion.permiso).toBe(`crm.cotizaciones.${recurso}.consultar`)
    expect(destino.matched.at(-1).components.default).toBeTypeOf('function')
  }
})

it('confirma seguimientos y tareas por cotización y conserva responsables al reasignarla', async () => {
  const { datos: asignacion } = await asignaciones.guardar(contexto, cotizacionId, { ejecutivoId: actor.id }, { actor })
  const { datos: origen } = await llamadas.crear(contexto, {
    cotizacionId, asunto: 'Llamada contextual', direccion: 'saliente',
    claveProgramacion: crypto.randomUUID(), fechaHoraProgramada: '2026-11-29T14:00:00Z',
  })
  const { datos: actual } = await seguimientos.crear(contexto, {
    ...seguimiento(), llamada: origen.id, responsableComercial: actor.id,
  })
  const datosTarea = { ...entrada(), titulo: 'Tarea contextual', tipo: 'llamada', prioridad: 'normal', llamada: origen.id, responsableAsignado: 'demo-usuario-local' }
  const { datos: tarea } = await tareas.crear(contexto, datosTarea)
  await expect(tareas.crear(contexto, datosTarea)).rejects.toMatchObject({ api: { estado: 409 } })
  await expect(seguimientos.crear(contexto, { ...seguimiento(), cotizacionId: 'cotizacion-local-802', llamada: origen.id })).rejects.toMatchObject({ api: { estado: 403 } })
  await expect(seguimientos.crear({ ...contexto, sucursalId: 'sucursal-ajena' }, seguimiento())).rejects.toMatchObject({ api: { estado: 404 } })
  const sinPermiso = { ...contexto, accesoCompromisosCotizacion: undefined }
  await expect(tareas.consultar(sinPermiso, tarea.id)).rejects.toMatchObject({ api: { estado: 403 } })
  const nuevaFecha = '2026-11-30T14:00:00Z'
  await seguimientos.reprogramar(contexto, actual.id, { fechaHoraProgramada: nuevaFecha })
  await seguimientos.completar(contexto, actual.id)
  await seguimientos.registrarResultado(contexto, actual.id, { resultado: 'completado', observaciones: 'Nota confirmada' })
  const agenda = await seguimientos.consultarAgenda(contexto, { desde: '2026-11-30T00:00:00Z', hasta: '2026-12-01T00:00:00Z' })
  expect(agenda.datos).toEqual(expect.arrayContaining([expect.objectContaining({ id: actual.id, cotizacion: expect.objectContaining({ folio: 'COT-LOCAL-801' }) })]))
  await tareas.iniciar(contexto, tarea.id)
  await tareas.completar(contexto, tarea.id)
  await tareas.reabrir(contexto, tarea.id)
  await asignaciones.guardar(contexto, cotizacionId, { ejecutivoId: 'ejecutivo-cotizacion-local-2', asignacionEsperadaId: asignacion.id, motivo: 'Cambio confirmado' }, { actor, reasignar: true })
  expect((await seguimientos.consultar(contexto, actual.id)).datos).toMatchObject({
    ejecutivoCotizacionHistorico: { id: actor.id }, responsableComercial: { id: actor.id }, autorRegistro: { id: actor.id },
    observaciones: 'Nota confirmada', estado: 'completado', llamada: { id: origen.id },
  })
  const sinGlobal = { ...contexto, accesoCompromisosCotizacion: { ...contexto.accesoCompromisosCotizacion, todas: false } }
  await expect(seguimientos.consultar(sinGlobal, actual.id)).rejects.toMatchObject({ api: { estado: 403 } })
  const mias = await tareas.consultarMias(sinGlobal, { usuarioId: actor.id, filter: { 'cotizacion.id': cotizacionId }, per_page: 1 })
  expect(mias.datos[0]).toMatchObject({ id: tarea.id, responsableAsignado: { id: 'demo-usuario-local' }, ejecutivoCotizacionHistorico: { id: actor.id } })
  expect((await seguimientos.consultar(contexto, 'demo-seguimiento-1')).datos.cotizacion).toBeUndefined()
})
