export const PERMISOS_ASIGNACIONES_COTIZACION = Object.freeze({
  consultar: 'crm.cotizaciones.asignaciones.consultar',
  mias: 'crm.cotizaciones.mis-cotizaciones.consultar',
  ejecutivos: 'crm.cotizaciones.ejecutivos.consultar',
  asignar: 'crm.cotizaciones.asignar',
  reasignar: 'crm.cotizaciones.reasignar',
  historial: 'crm.cotizaciones.asignaciones.historial.consultar',
})

export const RECURSO_ASIGNACIONES_COTIZACION = Object.freeze({ id: 'asignaciones-cotizacion', endpoint: null })

export const columnasResponsabilidad = [
  { identificador: 'responsable', campo: 'asignacion.ejecutivo.nombre', claveTitulo: 'crm.asignacionesCotizacion.responsable' },
  { identificador: 'estadoAsignacion', campo: 'asignacion', claveTitulo: 'crm.asignacionesCotizacion.estado' },
]
export const filtrosResponsabilidad = [
  { identificador: 'responsableId', campo: 'responsableId', tipo: 'seleccion', operador: 'igual' },
  { identificador: 'estadoAsignacion', campo: 'estadoAsignacion', tipo: 'seleccion', operador: 'igual' },
]
