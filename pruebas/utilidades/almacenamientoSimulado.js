/** Crea localStorage aislado en memoria; instalarlo sustituye solo el entorno de la prueba. */
export function crearAlmacenamientoSimulado({ iniciales = {}, bloqueado = false } = {}) {
  const registros = new Map(Object.entries(iniciales).map(([clave, valor]) => [clave, String(valor)]))
  let descriptorOriginal
  let instalado = false

  const almacenamiento = {
    get length() { return registros.size },
    getItem(clave) { return registros.has(String(clave)) ? registros.get(String(clave)) : null },
    setItem(clave, valor) { registros.set(String(clave), String(valor)) },
    removeItem(clave) { registros.delete(String(clave)) },
    clear() { registros.clear() },
    key(indice) { return [...registros.keys()][indice] ?? null },
  }

  function instalar() {
    if (instalado) return restaurar
    descriptorOriginal = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      enumerable: descriptorOriginal?.enumerable ?? true,
      ...(bloqueado
        ? { get() { throw new DOMException('Almacenamiento bloqueado para la prueba.', 'SecurityError') } }
        : { writable: true, value: almacenamiento }),
    })
    instalado = true
    return restaurar
  }

  function restaurar() {
    if (!instalado) return
    if (descriptorOriginal) Object.defineProperty(globalThis, 'localStorage', descriptorOriginal)
    else delete globalThis.localStorage
    instalado = false
  }

  return { almacenamiento, registros, instalar, restaurar }
}
