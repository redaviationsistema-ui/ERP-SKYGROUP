import { CONSULTA_MOVIMIENTO_REDUCIDO } from '@/compartido/composables/useMovimientoReducido'

const limpiezas = new WeakMap()

export const inclinacion = {
  mounted(elemento) {
    if (!window.matchMedia) return
    const capacidad = window.matchMedia('(hover: hover) and (pointer: fine)')
    const reduccion = window.matchMedia(CONSULTA_MOVIMIENTO_REDUCIDO)
    let marco = 0
    function restablecer() {
      cancelAnimationFrame(marco)
      elemento.style.removeProperty('--erp-inclinacion')
    }
    function mover(evento) {
      if (!capacidad.matches || reduccion.matches || evento.pointerType !== 'mouse') return
      cancelAnimationFrame(marco)
      const { clientX, clientY } = evento
      marco = requestAnimationFrame(() => {
        const { left, top, width, height } = elemento.getBoundingClientRect()
        if (!width || !height) return
        const limite = Number(getComputedStyle(elemento).getPropertyValue('--inclinacion-maxima')) || 4
        const angulo = (proporcion) => Math.max(-limite, Math.min(limite, proporcion * limite))
        elemento.style.setProperty('--erp-inclinacion',
          `perspective(900px) rotateX(${angulo(1 - 2 * (clientY - top) / height)}deg) rotateY(${angulo(2 * (clientX - left) / width - 1)}deg)`)
      })
    }
    elemento.addEventListener('pointermove', mover)
    elemento.addEventListener('pointerleave', restablecer)
    reduccion.addEventListener('change', restablecer)
    capacidad.addEventListener('change', restablecer)
    limpiezas.set(elemento, () => {
      restablecer()
      elemento.removeEventListener('pointermove', mover)
      elemento.removeEventListener('pointerleave', restablecer)
      reduccion.removeEventListener('change', restablecer)
      capacidad.removeEventListener('change', restablecer)
    })
  },
  unmounted(elemento) { limpiezas.get(elemento)?.(); limpiezas.delete(elemento) },
}
