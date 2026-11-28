export const TAMANOS_PAGINA = Object.freeze([10, 25, 50, 100])

export function validarNombreConsulta(nombre) {
  if (typeof nombre !== 'string' || !/^[a-zA-Z_][\w-]*(?:\.[a-zA-Z_][\w-]*)*$/.test(nombre)
    || nombre.split('.').some((parte) => ['__proto__', 'constructor', 'prototype'].includes(parte))) {
    throw new TypeError('Nombre de consulta inválido.')
  }
  return nombre
}

export function copiarValorConsulta(valor) {
  if (valor == null || typeof valor === 'string' || typeof valor === 'boolean' || Number.isFinite(valor)) return valor
  if (Array.isArray(valor)) return valor.filter((elemento) => elemento !== undefined).map(copiarValorConsulta)
  if (typeof valor === 'object' && [Object.prototype, null].includes(Object.getPrototypeOf(valor))) {
    return Object.fromEntries(Object.entries(valor).filter(([, dato]) => dato !== undefined).map(([clave, dato]) =>
      [validarNombreConsulta(clave), copiarValorConsulta(dato)]))
  }
  throw new TypeError('Valor de consulta inválido.')
}

export function validarEnteroPositivo(valor) {
  if (!Number.isSafeInteger(valor) || valor < 1) throw new RangeError('Se requiere un entero positivo.')
  return valor
}
