export const tareasListado = Object.freeze({ columnas: Object.freeze([
  { identificador: 'titulo', campo: 'titulo', claveTitulo: 'crm.tareas.campos.titulo', ordenable: true },
  { identificador: 'responsable', campo: 'responsableAsignado.nombre', claveTitulo: 'crm.tareas.campos.responsableAsignado' },
  { identificador: 'prioridad', campo: 'prioridad', claveTitulo: 'crm.tareas.campos.prioridad' },
  { identificador: 'venceEn', campo: 'venceEn', claveTitulo: 'crm.tareas.campos.venceEn', ordenable: true },
  { identificador: 'relacion', campo: 'empresa.nombre', claveTitulo: 'crm.tareas.campos.relacion' },
  { identificador: 'estado', campo: 'estado', claveTitulo: 'crm.tareas.campos.estado' },
]) })
