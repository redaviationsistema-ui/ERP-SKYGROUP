import { getCurrentScope, onScopeDispose, readonly, ref } from 'vue'

export function useBusqueda({ debounce = false, intervalo = 350, normalizarEspacios = true } = {}) {
  if (!Number.isFinite(intervalo) || intervalo < 0) throw new RangeError('Intervalo de búsqueda inválido.')
  const termino = ref('')
  const terminoAplicado = ref('')
  const buscando = ref(false)
  let temporizador
  let liberada = false

  function cancelarBusqueda() {
    clearTimeout(temporizador)
    buscando.value = false
  }

  function aplicarBusqueda() {
    if (liberada) return
    cancelarBusqueda()
    terminoAplicado.value = normalizarEspacios ? termino.value.trim().replace(/\s+/g, ' ') : termino.value
  }

  function establecerTermino(valor, { aplicar = true } = {}) {
    if (typeof valor !== 'string') throw new TypeError('La búsqueda requiere texto.')
    if (liberada) return
    cancelarBusqueda()
    termino.value = valor
    if (!aplicar) return
    if (!debounce) aplicarBusqueda()
    else {
      buscando.value = true
      temporizador = setTimeout(aplicarBusqueda, intervalo)
    }
  }

  if (getCurrentScope()) onScopeDispose(() => {
    liberada = true
    cancelarBusqueda()
  })

  return {
    termino: readonly(termino), terminoAplicado: readonly(terminoAplicado), buscando: readonly(buscando),
    establecerTermino, aplicarBusqueda, cancelarBusqueda,
    limpiarBusqueda: () => {
      establecerTermino('', { aplicar: false })
      aplicarBusqueda()
    },
  }
}
