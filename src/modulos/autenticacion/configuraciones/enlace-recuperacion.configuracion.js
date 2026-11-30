/** Parámetros provisionales de enlace; confirmar nombres con el contrato Laravel antes de producción. */
export const PARAMETROS_ENLACE_RECUPERACION = Object.freeze({
  correo: 'email',
  token: 'token',
})

/** Acepta un solo valor de texto para evitar ambigüedad en parámetros repetidos. */
export function leerParametroEnlace(query, nombre) {
  const valor = query?.[nombre]
  return typeof valor === 'string' && valor.length > 0 ? valor : ''
}
