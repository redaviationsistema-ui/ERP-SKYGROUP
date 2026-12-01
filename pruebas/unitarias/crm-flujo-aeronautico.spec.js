// @vitest-environment jsdom
import { createPinia, setActivePinia } from 'pinia'
import { expect, it, vi } from 'vitest'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { clienteApi } from '@/servicios/api/cliente'
import { contextoDemostracion, identidadDemostracion as actor } from '@/desarrollo/demostracion.configuracion'
import { permisosDemostracion, rolesDemostracion } from '@/desarrollo/demostracion.permisos'
import { servicioLineasNegocio as lineas } from '@/modulos/crm/servicios/lineas-negocio.servicio'
import { servicioSolicitudesComerciales as solicitudes } from '@/modulos/crm/servicios/solicitudes-comerciales.servicio'
import { servicioProspectos as prospectos } from '@/modulos/crm/servicios/prospectos.servicio'
import { servicioOportunidades as oportunidades } from '@/modulos/crm/servicios/oportunidades.servicio'
import { servicioCotizacionesCrm as cotizaciones } from '@/modulos/crm/servicios/cotizaciones-crm.servicio'
import { servicioAsignacionesCotizacion as asignaciones } from '@/modulos/crm/servicios/asignaciones-cotizacion.servicio'
import { servicioLlamadas as llamadas } from '@/modulos/crm/servicios/llamadas.servicio'
import { servicioSeguimientos as seguimientos } from '@/modulos/crm/servicios/seguimientos.servicio'
import { servicioActividades as actividades } from '@/modulos/crm/servicios/actividades.servicio'
import { servicioTareas as tareas } from '@/modulos/crm/servicios/tareas.servicio'
import { servicioHistorialComercial as historial } from '@/modulos/crm/servicios/historial-comercial.servicio'
import { consultarDashboardCrm } from '@/modulos/crm/servicios/dashboard-crm.servicio'
import { consultarReporteCrm } from '@/modulos/crm/servicios/reportes-crm.servicio'

it('recorre la captación, operación, reasignación y analítica de la misma cotización local', async () => {
  vi.stubEnv('VITE_MODO_DEMOSTRACION', 'true')
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-30T18:00:00Z'))
  const api = vi.spyOn(clienteApi, 'request')
  const sesion = useAlmacenSesion(createPinia())
  const cambiarContexto = (contextoEmpresarial) => { sesion.sesion = { autenticada: true, contextoEmpresarial } }
  const cotizacionId = 'cotizacion-local-801'
  const folio = 'COT-LOCAL-801'
  const instante = '2026-11-30T18:00:00Z'
  const fecha = '2026-11-30'
  const entrada = () => ({ cotizacionId, claveCreacion: crypto.randomUUID() })
  sesion.estado = 'autenticada'
  sesion.modoDemostracionActivo = true
  sesion.usuario = { ...actor, roles: rolesDemostracion, permisos: permisosDemostracion }
  cambiarContexto(contextoDemostracion)

  try {
    const { datos: linea } = await lineas.consultar('demo-linea-negocio-1')
    const { datos: solicitud } = await solicitudes.crear({
      lineaNegocioId: linea.id, canal: 'web', interesado: { nombre: 'Interesado de auditoría' },
      fechaRecepcion: fecha, asunto: 'Captación de auditoría', estadoAtencion: 'recibida', prioridad: 'normal',
    })
    const clasificacion = { lineaNegocioId: linea.id, solicitudComercialId: solicitud.id }
    const { datos: prospecto } = await prospectos.crear({ ...clasificacion, nombre: 'Prospecto de auditoría' })
    const { datos: oportunidad } = await oportunidades.crear({
      ...clasificacion, titulo: 'Oportunidad de auditoría', prospecto: prospecto.id, etapaComercial: 'nueva', estado: 'abierta',
    })
    await expect(solicitudes.actualizarParcial(solicitud.id, { prospectoId: prospecto.id, oportunidadId: oportunidad.id }))
      .resolves.toMatchObject({ datos: { prospectoId: prospecto.id, oportunidadId: oportunidad.id } })
    const original = (await cotizaciones.consultar(cotizacionId)).datos
    expect(original).toMatchObject({ folio, estadoOriginal: 'validated', estadoVentaOriginal: 'seguimiento', moneda: null })
    expect((await cotizaciones.partidas(cotizacionId)).datos.partidas).toHaveLength(3)
    await cotizaciones.vincular(cotizacionId, { ...clasificacion, prospectoId: prospecto.id, oportunidadId: oportunidad.id })
    const { datos: asignacion } = await asignaciones.asignar(cotizacionId, { ejecutivoId: actor.id })
    expect((await asignaciones.mias()).datos.map(({ id }) => id)).toContain(cotizacionId)

    const { datos: llamada } = await llamadas.crear({
      cotizacionId, asunto: 'Llamada de auditoría', direccion: 'saliente', claveProgramacion: crypto.randomUUID(),
      fechaHoraProgramada: instante,
    })
    await llamadas.iniciar(llamada.id)
    vi.setSystemTime(new Date('2026-11-30T18:05:00Z'))
    await expect(llamadas.finalizar(llamada.id)).resolves.toMatchObject({ datos: { estado: 'completada' } })
    const { datos: seguimiento } = await seguimientos.crear({
      ...entrada(), llamada: llamada.id, asunto: 'Seguimiento de auditoría', tipo: 'llamada', prioridad: 'normal',
      fechaHoraProgramada: instante, responsableComercial: actor.id,
    })
    const { datos: tarea } = await tareas.crear({
      ...entrada(), llamada: llamada.id, titulo: 'Tarea de auditoría', tipo: 'llamada', prioridad: 'normal',
      responsableAsignado: 'demo-usuario-local',
    })
    const { datos: actividad } = await actividades.crear({ ...entrada(), asunto: 'Actividad de auditoría', tipo: 'nota', fechaHora: instante })
    const agenda = await seguimientos.consultarAgenda({ desde: instante, hasta: '2026-12-01T00:00:00Z' })
    expect(agenda.datos.map(({ id }) => id)).toContain(seguimiento.id)
    const consultarMisTareas = () => tareas.consultarMias({ usuarioId: actor.id, filter: { 'cotizacion.id': cotizacionId } })
    expect((await consultarMisTareas()).datos.map(({ id }) => id)).toContain(tarea.id)

    const siguienteEjecutivo = 'ejecutivo-cotizacion-local-2'
    await asignaciones.reasignar(cotizacionId, {
      asignacionEsperadaId: asignacion.id, ejecutivoId: siguienteEjecutivo, motivo: 'Reasignación de auditoría',
    })
    expect((await asignaciones.mias()).datos).toEqual([])
    expect((await consultarMisTareas()).datos.find(({ id }) => id === tarea.id)).toMatchObject({
      responsableAsignado: { id: 'demo-usuario-local' },
    })
    expect(sesion.permisos).toEqual(permisosDemostracion)
    const eventos = (await historial.consultarPorEntidad('cotizaciones', cotizacionId, { per_page: 50 })).datos
    expect(eventos).toEqual(expect.arrayContaining(['cotizacionVinculada', 'cotizacionAsignada', 'cotizacionReasignada', 'llamadaFinalizada']
      .map((tipo) => expect.objectContaining({ tipo, autor: expect.objectContaining({ id: actor.id }) }))))
    expect(new Set(eventos.map(({ id }) => id)).size).toBe(eventos.length)

    const dashboard = await consultarDashboardCrm({ fechaInicial: fecha, fechaFinal: fecha })
    for (const [recurso, registro] of [['llamadas', llamada], ['seguimientos', seguimiento], ['tareas', tarea], ['actividades', actividad]]) {
      expect(dashboard.registros[recurso].filter(({ id }) => id === registro.id)).toHaveLength(1)
    }
    const reporte = await consultarReporteCrm('asignaciones', { busqueda: folio, filtros: { responsable: siguienteEjecutivo } })
    expect(reporte).toMatchObject({ total: 1, registros: [{ folio, responsable: { id: siguienteEjecutivo } }] })

    const consultaAnterior = solicitudes.consultar(solicitud.id)
    const lineaAnterior = lineas.consultar(linea.id)
    const cambioAnterior = solicitudes.actualizarParcial(solicitud.id, { asunto: 'Cambio obsoleto' })
    cambiarContexto({ ...contextoDemostracion, sucursalId: 'otra-sucursal' })
    await Promise.all([consultaAnterior, lineaAnterior, cambioAnterior].map((pendiente) =>
      expect(pendiente).rejects.toMatchObject({ api: { estado: 403 } })))
    await expect(cotizaciones.consultar(cotizacionId)).rejects.toMatchObject({ api: { estado: 404 } })
    await expect(solicitudes.consultar(solicitud.id)).rejects.toMatchObject({ api: { estado: 404 } })
    cambiarContexto({ ...contextoDemostracion, empresaId: 'otra-empresa' })
    await expect(cotizaciones.consultar(cotizacionId)).rejects.toMatchObject({ api: { estado: 404 } })
    cambiarContexto(contextoDemostracion)
    expect((await solicitudes.consultar(solicitud.id)).datos.asunto).toBe(solicitud.asunto)
    expect(api).not.toHaveBeenCalled()
  } finally {
    vi.restoreAllMocks()
    vi.useRealTimers()
    vi.unstubAllEnvs()
    setActivePinia(undefined)
  }
})
