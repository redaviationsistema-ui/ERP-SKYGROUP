import { computed, readonly, shallowRef, toValue, watch } from 'vue'
import { esIdentificadorRecurso } from '../contratos/recursos.contratos'

export function useSeleccionRegistros(registros, {
  propiedadIdentificador = 'id',
  obtenerIdentificador = (registro) => registro?.[propiedadIdentificador],
  conservarFueraDePagina = false,
} = {}) {
  const ids = shallowRef(new Set())
  const disponibles = computed(() => new Set((toValue(registros) ?? []).map(obtenerIdentificador).filter(esIdentificadorRecurso)))
  const seleccionados = computed(() => Object.freeze([...ids.value]))
  const cantidadEnPagina = computed(() => seleccionados.value.filter((id) => disponibles.value.has(id)).length)

  watch(disponibles, (pagina) => {
    if (!conservarFueraDePagina) {
      ids.value = new Set(seleccionados.value.filter((id) => pagina.has(id)))
    }
  }, { flush: 'sync' })

  function estaSeleccionado(id) { return ids.value.has(id) }
  function seleccionar(id) {
    if (esIdentificadorRecurso(id) && (conservarFueraDePagina || disponibles.value.has(id))) {
      ids.value = new Set([...ids.value, id])
    }
  }

  function deseleccionar(id) {
    if (estaSeleccionado(id)) ids.value = new Set(seleccionados.value.filter((valor) => valor !== id))
  }

  function alternar(id) {
    if (estaSeleccionado(id)) deseleccionar(id)
    else seleccionar(id)
  }

  return {
    seleccionados: readonly(seleccionados),
    cantidadSeleccionada: computed(() => ids.value.size),
    tieneSeleccion: computed(() => ids.value.size > 0),
    todosSeleccionados: computed(() => disponibles.value.size > 0 && cantidadEnPagina.value === disponibles.value.size),
    seleccionParcial: computed(() => cantidadEnPagina.value > 0 && cantidadEnPagina.value < disponibles.value.size),
    seleccionar,
    deseleccionar,
    alternar,
    seleccionarTodos: () => { ids.value = new Set([...ids.value, ...disponibles.value]) },
    limpiarSeleccion: () => { ids.value = new Set() },
    estaSeleccionado,
  }
}
