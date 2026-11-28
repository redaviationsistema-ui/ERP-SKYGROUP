import {
  IDIOMAS_DISPONIBLES,
  PREFERENCIAS_PREDETERMINADAS,
} from '@/compartido/contratos/preferencias.contratos'
import { localePrimeVueIngles } from './en-US'
import { localePrimeVueEspanol } from './es-MX'

function congelarRecursivamente(valor) {
  if (valor && typeof valor === 'object' && !Object.isFrozen(valor)) {
    Object.values(valor).forEach(congelarRecursivamente)
    Object.freeze(valor)
  }
  return valor
}

function copiarConfiguracion(valor) {
  if (Array.isArray(valor)) return valor.map(copiarConfiguracion)
  if (valor && typeof valor === 'object') {
    return Object.fromEntries(
      Object.entries(valor).map(([clave, contenido]) => [clave, copiarConfiguracion(contenido)]),
    )
  }
  return valor
}

export const LOCALES_PRIMEVUE = congelarRecursivamente({
  'es-MX': localePrimeVueEspanol,
  'en-US': localePrimeVueIngles,
})

/**
 * Devuelve una copia independiente del locale compatible con PrimeVue.
 * @param {string|null|undefined} idioma
 * @returns {import('primevue/config').PrimeVueLocaleOptions}
 */
export function obtenerLocalePrimeVue(idioma) {
  const idiomaValido = IDIOMAS_DISPONIBLES.includes(idioma)
    ? idioma
    : PREFERENCIAS_PREDETERMINADAS.idioma

  return copiarConfiguracion(LOCALES_PRIMEVUE[idiomaValido])
}
