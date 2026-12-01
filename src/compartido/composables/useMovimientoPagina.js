import { nextTick, onScopeDispose, watch } from 'vue'
import { useRoute } from 'vue-router'
import { duracionMovimiento, useMovimientoReducido } from './useMovimientoReducido'

export function useMovimientoPagina() {
  const ruta = useRoute()
  const reducido = useMovimientoReducido()
  let animacion
  let revision = 0

  watch(reducido, (valor) => { if (valor) animacion?.cancel() })
  watch(() => ruta.matched.at(-1), async (registro, anterior) => {
    const actual = ++revision
    animacion?.cancel()
    if (!anterior || !registro || reducido.value) return
    await nextTick()
    if (actual !== revision || reducido.value) return
    const duracion = duracionMovimiento('--movimiento-corto')
    const principal = document.querySelector('#app main')
    if (!principal?.animate || !duracion) return
    const curva = getComputedStyle(principal).getPropertyValue('--curva-entrada').trim()
    animacion = principal.animate([{ opacity: .76 }, { opacity: 1 }], {
      duration: duracion, easing: curva || 'ease-out', id: 'erp-transicion-pagina',
    })
  }, { flush: 'post' })

  onScopeDispose(() => { revision += 1; animacion?.cancel() })
}
