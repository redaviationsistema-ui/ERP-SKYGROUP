import { computed, shallowRef, toValue } from 'vue'
import { copiarValoresFormulario, esObjetoFormulario, rutasRelacionadas, segmentosCampo } from '../utilidades/valores-formulario'

function comparar(anterior, actual, ruta, cambios) {
  if (Object.is(anterior, actual)) return
  if (anterior instanceof Date && actual instanceof Date && Object.is(anterior.getTime(), actual.getTime())) return
  const objetos = esObjetoFormulario(anterior) && esObjetoFormulario(actual)
  const arreglos = Array.isArray(anterior) && Array.isArray(actual) && anterior.length === actual.length
  if (!objetos && !arreglos) {
    cambios.push({ ruta, tipo: 'modificado', anterior, valor: actual })
    return
  }

  for (const clave of new Set([...Object.keys(anterior), ...Object.keys(actual)])) {
    const campo = ruta ? ruta + '.' + clave : clave
    if (!Object.hasOwn(actual, clave)) cambios.push({ ruta: campo, tipo: 'eliminado', anterior: anterior[clave] })
    else if (!Object.hasOwn(anterior, clave)) cambios.push({ ruta: campo, tipo: 'agregado', valor: actual[clave] })
    else comparar(anterior[clave], actual[clave], campo, cambios)
  }
}

export function compararValoresFormulario(anterior, actual) {
  const resultado = []
  comparar(anterior, actual, '', resultado)
  return resultado
}

export function useCambiosFormulario(valores, iniciales = toValue(valores)) {
  const lineaBase = shallowRef(copiarValoresFormulario(iniciales))
  const cambios = computed(() => compararValoresFormulario(lineaBase.value, toValue(valores)))
  const camposModificados = computed(() => Object.freeze(cambios.value.map(({ ruta }) => ruta)))

  function establecerLineaBase(nueva = toValue(valores)) {
    lineaBase.value = copiarValoresFormulario(nueva)
  }

  return {
    modificado: computed(() => cambios.value.length > 0),
    camposModificados,
    tieneCambio: (ruta) => {
      segmentosCampo(ruta)
      return camposModificados.value.some((campo) => campo === '' || rutasRelacionadas(campo, ruta))
    },
    obtenerCambios: () => copiarValoresFormulario(cambios.value),
    establecerLineaBase,
    restablecerCambios: () => establecerLineaBase(),
    obtenerLineaBase: () => copiarValoresFormulario(lineaBase.value),
  }
}
