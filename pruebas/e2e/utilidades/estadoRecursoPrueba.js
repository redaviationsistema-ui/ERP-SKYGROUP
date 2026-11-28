const registros = new Map([
  [0, { id: 0, nombre: 'Registro 0', cantidad: 0, activo: false, importe: '9007199254740993.23', fecha: '2024-02-29', interno: 'Solo servidor' }],
  ['ABC-01', { id: 'ABC-01', nombre: 'Registro ABC-01', cantidad: 0, activo: false, importe: '9007199254740993.23', fecha: '2024-02-29', interno: 'Solo servidor' }],
  ['vacio', { id: 'vacio', nombre: 'Registro vacio', cantidad: 0, activo: false, importe: '9007199254740993.23', fecha: null, interno: 'Solo servidor' }],
])

function claveRegistroPrueba(id) {
  if (typeof id === 'string' && /^(0|[1-9]\d*)$/.test(id)) return Number(id)
  return typeof id === 'string' ? id : Number(id)
}

export function obtenerRegistroPrueba(id) {
  const clave = claveRegistroPrueba(id)
  return registros.get(clave) ?? null
}

export function guardarRegistroPrueba(id, datos) {
  const clave = claveRegistroPrueba(id)
  const anterior = registros.get(clave) ?? { id: clave, nombre: '', cantidad: 0, activo: false, importe: null, fecha: null, interno: 'Solo servidor' }
  registros.set(clave, { ...anterior, ...datos, id: clave })
}
