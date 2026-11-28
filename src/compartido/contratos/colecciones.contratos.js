import { isProxy, toRaw } from 'vue'
import { ErrorContratoRecurso } from '@/servicios/recursos'

export function interpretarErrorRecurso(error, normalizado) {
  if (error instanceof ErrorContratoRecurso) {
    return Object.freeze({
      tipo: 'contrato',
      claveMensaje: 'errores.api.inesperado',
      estado: error.estado,
      operacion: error.operacion,
      parte: error.parte,
      incidencias: Object.freeze([...error.incidencias]),
    })
  }
  return normalizado
}

export function copiarParametros(parametros) {
  if (isProxy(parametros)) parametros = toRaw(parametros)
  if (Array.isArray(parametros)) return parametros.map(copiarParametros)
  if (parametros instanceof Date) return new Date(parametros.getTime())
  if (parametros instanceof URLSearchParams) return new URLSearchParams(parametros)
  if (parametros && [Object.prototype, null].includes(Object.getPrototypeOf(parametros))) {
    return Object.fromEntries(Object.entries(parametros).map(([clave, valor]) => [clave, copiarParametros(valor)]))
  }
  return parametros
}
