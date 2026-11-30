export const tareasFiltros = Object.freeze([
  { identificador: 'estado', campo: 'estado', tipo: 'texto', operador: 'igual' },
  { identificador: 'prioridad', campo: 'prioridad', tipo: 'texto', operador: 'igual' },
  { identificador: 'tipo', campo: 'tipo', tipo: 'texto', operador: 'igual' },
  { identificador: 'responsable', campo: 'responsableAsignado.id', tipo: 'seleccion', operador: 'igual' },
  { identificador: 'empresa', campo: 'empresa.id', tipo: 'texto', operador: 'igual' },
  { identificador: 'venceDesde', campo: 'venceDesde', tipo: 'fecha', operador: 'igual' },
  { identificador: 'venceHasta', campo: 'venceHasta', tipo: 'fecha', operador: 'igual' },
])
