import {
  DENSIDADES_DISPONIBLES,
  PREFERENCIAS_PREDETERMINADAS,
} from '@/compartido/contratos/preferencias.contratos'

const CLASES_DENSIDAD = Object.freeze(
  DENSIDADES_DISPONIBLES.map((densidad) => `densidad-${densidad}`),
)

/**
 * Valida una preferencia de densidad sin modificar estado externo.
 * @param {string|null|undefined} preferencia
 * @returns {'compacta'|'normal'|'amplia'}
 */
export function resolverDensidad(preferencia) {
  return DENSIDADES_DISPONIBLES.includes(preferencia)
    ? preferencia
    : PREFERENCIAS_PREDETERMINADAS.densidad
}

/**
 * Aplica una única clase de densidad sin alterar otras clases del elemento raíz.
 * @param {string|null|undefined} densidad
 * @param {Element|undefined} elementoRaiz
 * @returns {'compacta'|'normal'|'amplia'|false}
 */
export function aplicarDensidad(densidad, elementoRaiz) {
  const densidadValida = resolverDensidad(densidad)
  const raiz = elementoRaiz === undefined
    ? (typeof document === 'undefined' ? null : document.documentElement)
    : elementoRaiz

  if (!raiz?.classList) return false

  raiz.classList.remove(...CLASES_DENSIDAD)
  raiz.classList.add(`densidad-${densidadValida}`)

  return densidadValida
}
