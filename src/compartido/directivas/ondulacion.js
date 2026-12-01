import { duracionMovimiento } from '@/compartido/composables/useMovimientoReducido'

const limpiezas = new WeakMap()
export const ondulacion = {
  mounted(elemento) {
    let reflejo
    let onda
    function retirar() { reflejo?.cancel(); onda?.remove() }
    function activar(evento) {
      if (elemento.disabled || evento.button !== 0 || elemento.querySelector('.p-ink')) return
      const duration = duracionMovimiento('--movimiento-lento')
      if (!duration || typeof elemento.animate !== 'function') return
      retirar()
      const { left, top, width, height } = elemento.getBoundingClientRect()
      const radio = Math.hypot(width, height)
      onda = document.createElement('span')
      onda.className = 'erp-onda'
      onda.setAttribute('aria-hidden', 'true')
      Object.assign(onda.style, {
        left: `${evento.clientX - left}px`, top: `${evento.clientY - top}px`,
        width: `${2 * radio}px`, height: `${2 * radio}px`,
      })
      elemento.append(onda)
      const actual = onda
      reflejo = onda.animate([{ scale: 0, opacity: .3 }, { scale: 1, opacity: 0 }], { duration, easing: 'ease-out' })
      reflejo.finished.then(() => actual.remove(), () => actual.remove())
    }
    elemento.addEventListener('pointerdown', activar)
    limpiezas.set(elemento, () => { retirar(); elemento.removeEventListener('pointerdown', activar) })
  },
  unmounted(elemento) { limpiezas.get(elemento)?.(); limpiezas.delete(elemento) },
}
