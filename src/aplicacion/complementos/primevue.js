import PrimeVue from 'primevue/config'
import ToastService from 'primevue/toastservice'
import Aura from '@primeuix/themes/aura'
import { PREFERENCIAS_PREDETERMINADAS } from '@/compartido/contratos/preferencias.contratos'
import { obtenerLocalePrimeVue } from '@/idiomas/primevue'

let idiomaConfigurado = PREFERENCIAS_PREDETERMINADAS.idioma
let establecerLocaleEnConfiguracion = null

export const configuracionPrimeVue = {
  ripple: false,
  unstyled: false,
  theme: {
    preset: Aura,
    options: {
      prefix: 'p',
      darkModeSelector: '.tema-oscuro',
      cssLayer: {
        name: 'primevue',
        order: 'theme, base, primevue, components, utilities',
      },
    },
  },
}

export function registrarPrimeVue(aplicacion, idioma = PREFERENCIAS_PREDETERMINADAS.idioma) {
  idiomaConfigurado = idioma
  configuracionPrimeVue.locale = obtenerLocalePrimeVue(idiomaConfigurado)
  aplicacion.use(PrimeVue, configuracionPrimeVue)
  aplicacion.use(ToastService)
}

/**
 * Cambia el locale de la instancia PrimeVue desde la configuración pública de la aplicación.
 * @param {string|null|undefined} idioma
 * @returns {boolean} Indica si la instancia ya tenía registrado el acceso reactivo.
 */
export function actualizarLocalePrimeVue(idioma) {
  idiomaConfigurado = idioma
  const locale = obtenerLocalePrimeVue(idiomaConfigurado)
  if (!establecerLocaleEnConfiguracion) return false

  establecerLocaleEnConfiguracion(locale)
  return true
}

/**
 * Registra el acceso entregado por usePrimeVue() desde un componente Vue.
 * @param {(locale: import('primevue/config').PrimeVueLocaleOptions) => void} actualizar
 * @returns {() => void}
 */
export function registrarActualizadorLocalePrimeVue(actualizar) {
  establecerLocaleEnConfiguracion = actualizar
  actualizar(obtenerLocalePrimeVue(idiomaConfigurado))

  return () => {
    if (establecerLocaleEnConfiguracion === actualizar) {
      establecerLocaleEnConfiguracion = null
    }
  }
}
