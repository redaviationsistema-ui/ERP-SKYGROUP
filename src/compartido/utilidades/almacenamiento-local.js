const PREFIJO = 'erp:'

function obtenerAlmacenamiento() {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

export function leerAlmacenamiento(clave, validar) {
  try {
    const contenido = obtenerAlmacenamiento()?.getItem(`${PREFIJO}${clave}`)
    if (contenido === undefined || contenido === null) return null
    const dato = JSON.parse(contenido)
    return validar(dato) ? dato : null
  } catch {
    return null
  }
}

export function guardarAlmacenamiento(clave, dato) {
  try {
    const almacenamiento = obtenerAlmacenamiento()
    if (!almacenamiento) return false
    almacenamiento.setItem(`${PREFIJO}${clave}`, JSON.stringify(dato))
    return true
  } catch {
    return false
  }
}

export function eliminarAlmacenamiento(clave) {
  try {
    const almacenamiento = obtenerAlmacenamiento()
    if (!almacenamiento) return false
    almacenamiento.removeItem(`${PREFIJO}${clave}`)
    return true
  } catch {
    return false
  }
}
