import { readonly, shallowRef } from 'vue'
import { validarNombreConsulta } from '../contratos/consultas.contratos'

export function useOrdenamiento({ camposPermitidos = [], ordenamientoInicial = [], multiple = true } = {}) {
  const autorizados = new Set(camposPermitidos.map(validarNombreConsulta))

  function validarCampo(campo) {
    if (!autorizados.has(campo)) throw new TypeError('Campo de ordenamiento no autorizado.')
  }

  function normalizar(elementos) {
    const campos = new Set()
    const resultado = []
    for (const { campo, direccion } of elementos) {
      validarCampo(campo)
      if (!['asc', 'desc'].includes(direccion)) throw new TypeError('Dirección de ordenamiento inválida.')
      if (!campos.has(campo)) resultado.push({ campo, direccion })
      campos.add(campo)
    }
    return multiple ? resultado : resultado.slice(0, 1)
  }

  const inicial = normalizar(ordenamientoInicial)
  const ordenamiento = shallowRef(inicial)
  const obtenerDireccion = (campo) => ordenamiento.value.find((elemento) => elemento.campo === campo)?.direccion
  function establecerOrdenamiento(elementos) { ordenamiento.value = normalizar(elementos) }
  function eliminarOrdenamiento(campo) {
    ordenamiento.value = ordenamiento.value.filter((elemento) => elemento.campo !== campo)
  }

  function alternarOrdenamiento(campo) {
    validarCampo(campo)
    const actual = obtenerDireccion(campo)
    if (actual === 'desc') eliminarOrdenamiento(campo)
    else if (actual === 'asc') establecerOrdenamiento(ordenamiento.value.map((elemento) =>
      elemento.campo === campo ? { campo, direccion: 'desc' } : elemento))
    else establecerOrdenamiento([...(multiple ? ordenamiento.value : []), { campo, direccion: 'asc' }])
  }

  return {
    ordenamiento: readonly(ordenamiento), establecerOrdenamiento, alternarOrdenamiento, obtenerDireccion, eliminarOrdenamiento,
    limpiarOrdenamiento: () => { ordenamiento.value = [] },
    restablecerOrdenamiento: () => { ordenamiento.value = inicial },
  }
}
