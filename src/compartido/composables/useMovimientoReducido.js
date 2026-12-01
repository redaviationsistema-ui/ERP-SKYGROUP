import { useMediaQuery } from '@vueuse/core'

export const CONSULTA_MOVIMIENTO_REDUCIDO = '(prefers-reduced-motion: reduce)'

export function useMovimientoReducido() {
  return useMediaQuery(CONSULTA_MOVIMIENTO_REDUCIDO)
}

export function duracionMovimiento(token) {
  if (typeof window === 'undefined' || typeof window.getComputedStyle !== 'function' || window.matchMedia?.(CONSULTA_MOVIMIENTO_REDUCIDO)?.matches) return 0
  const valor = window.getComputedStyle(document.documentElement).getPropertyValue(token).trim()
  return (Number.parseFloat(valor) || 0) * (valor.endsWith('ms') ? 1 : 1000)
}
