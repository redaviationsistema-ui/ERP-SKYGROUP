import {
  PREFERENCIAS_PREDETERMINADAS,
  TEMAS_DISPONIBLES,
} from '@/compartido/contratos/preferencias.contratos'

const TEMAS_EFECTIVOS = Object.freeze(['claro', 'oscuro'])
const CLASES_TEMA = Object.freeze(['tema-claro', 'tema-oscuro'])

/**
 * Resuelve la preferencia almacenada a un tema visual efectivo.
 * @param {string|null|undefined} preferencia
 * @param {boolean} sistemaOscuro
 * @returns {'claro'|'oscuro'}
 */
export function resolverTema(preferencia, sistemaOscuro = false) {
  const temaPreferido = TEMAS_DISPONIBLES.includes(preferencia)
    ? preferencia
    : PREFERENCIAS_PREDETERMINADAS.tema

  if (temaPreferido === 'automatico') return sistemaOscuro === true ? 'oscuro' : 'claro'
  return temaPreferido === 'oscuro' ? 'oscuro' : 'claro'
}

/**
 * Lee la preferencia oscura del sistema; si el entorno no la expone, usa tema claro.
 * @returns {boolean}
 */
export function obtenerTemaDelSistema() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false

  try {
    return window.matchMedia('(prefers-color-scheme: dark)').matches === true
  } catch {
    return false
  }
}

/**
 * Aplica una clase de tema al elemento raíz sin cambiar otras clases.
 * @param {'claro'|'oscuro'} temaEfectivo
 * @param {Element|undefined} elementoRaiz
 * @returns {'claro'|'oscuro'|false}
 */
export function aplicarTema(temaEfectivo, elementoRaiz) {
  if (!TEMAS_EFECTIVOS.includes(temaEfectivo)) return false

  const raiz = elementoRaiz === undefined
    ? (typeof document === 'undefined' ? null : document.documentElement)
    : elementoRaiz

  if (!raiz?.classList) return false

  raiz.classList.remove(...CLASES_TEMA)
  raiz.classList.add(`tema-${temaEfectivo}`)

  return temaEfectivo
}
