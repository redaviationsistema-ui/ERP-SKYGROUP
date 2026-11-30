import { esIdentificadorRecurso } from './recursos.contratos'

export const TIPOS_ACCION_RECURSO = Object.freeze(['individual', 'masiva', 'navegacion'])

export function prepararAcciones(acciones, tipoEsperado) {
  if (!Array.isArray(acciones)) throw new TypeError('Las acciones deben proporcionarse mediante una lista.')
  const ids = new Set()
  return acciones.map((accion) => {
    const id = accion.id ?? accion.identificador
    const tipo = accion.tipo ?? tipoEsperado ?? 'individual'
    if (typeof id !== 'string' || !id.trim() || ids.has(id)
      || !TIPOS_ACCION_RECURSO.includes(tipo)
      || (tipoEsperado && tipo !== tipoEsperado)) {
      throw new TypeError('Configuración de acción inválida.')
    }
    ids.add(id)
    return {
      ...accion,
      id,
      tipo,
      claveEtiqueta: accion.claveEtiqueta ?? accion.claveTitulo,
      visible: accion.visible ?? true,
      disponible: accion.disponible ?? true,
      deshabilitado: accion.deshabilitado ?? false,
      confirmar: accion.confirmar ?? accion.confirmacion ?? false,
    }
  }).filter((accion) => accion.visible !== false)
}

export function accionDisponible(accion, registro, puedeAutorizar = () => true) {
  if (!accion || accion.visible === false || accion.deshabilitado === true) return false
  const requisitos = accion.requisitosAutorizacion ?? accion.autorizacion
  if (requisitos != null && !puedeAutorizar(requisitos)) return false
  if (typeof accion.disponible === 'function') return accion.disponible(registro) !== false
  if (typeof accion.visible === 'function') return accion.visible(registro) !== false
  return accion.disponible !== false
}

export function normalizarResultadoMasivo(total) {
  if (!Number.isInteger(total) || total < 0) throw new TypeError('El total de operaciones no es válido.')
  return {
    solicitado: total,
    ejecutados: 0,
    confirmados: [],
    fallidos: [],
    inciertos: [],
    noEjecutados: [],
    ejecutados: 0,
  }
}

export function copiarIdentificadoresSeleccionados(ids) {
  if (!Array.isArray(ids)) throw new TypeError('Los identificadores seleccionados deben ser una lista.')
  return [...new Map(ids.filter(esIdentificadorRecurso).map((id) => [typeof id + ':' + id, id])).values()]
}
