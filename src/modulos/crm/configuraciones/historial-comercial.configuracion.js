export const tiposEventoHistorial = Object.freeze([
  'registroCreado', 'registroActualizado', 'etapaCambiada', 'llamadaIniciada', 'llamadaFinalizada',
  'seguimientoCompletado', 'seguimientoReprogramado', 'actividadRegistrada', 'tareaAsignada',
  'tareaReasignada', 'tareaFinalizada', 'tareaActualizada',
])

export const recursosHistorial = Object.freeze([
  'empresas', 'clientes', 'contactos', 'prospectos', 'oportunidades', 'llamadas', 'seguimientos', 'actividades', 'tareas',
])

export const camposHistorial = Object.freeze([
  { identificador: 'tipo', claveTitulo: 'crm.historial.campos.tipo' },
  { identificador: 'recurso', claveTitulo: 'crm.historial.campos.recurso' },
  { identificador: 'responsable', claveTitulo: 'crm.historial.campos.responsable' },
  { identificador: 'estadoAnterior', claveTitulo: 'crm.historial.campos.estadoAnterior' },
  { identificador: 'estadoPosterior', claveTitulo: 'crm.historial.campos.estadoPosterior' },
  { identificador: 'resultado', claveTitulo: 'crm.historial.campos.resultado' },
])
