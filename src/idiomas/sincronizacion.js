import { watch } from 'vue'
import { useAlmacenPreferencias } from '@/almacenes/preferencias.almacen'
import {
  IDIOMAS_DISPONIBLES,
  PREFERENCIAS_PREDETERMINADAS,
} from '@/compartido/contratos/preferencias.contratos'
import { internacionalizacion } from './index'
import { actualizarLocalePrimeVue } from '@/aplicacion/complementos/primevue'

let detenerSincronizacion = null

export function sincronizarIdioma(pinia, alCambiarIdioma = () => {}) {
  detenerSincronizacion?.()

  const preferencias = useAlmacenPreferencias(pinia)
  const detenerObservador = watch(
    () => preferencias.idioma,
    (idioma) => {
      const idiomaValido = IDIOMAS_DISPONIBLES.includes(idioma)
        ? idioma
        : PREFERENCIAS_PREDETERMINADAS.idioma

      internacionalizacion.global.locale.value = idiomaValido
      if (typeof document !== 'undefined') {
        document.documentElement.lang = idiomaValido
      }
      actualizarLocalePrimeVue(idiomaValido)
      alCambiarIdioma(idiomaValido)
    },
    { immediate: true, flush: 'sync' },
  )

  detenerSincronizacion = detenerObservador
  return () => {
    detenerObservador()
    if (detenerSincronizacion === detenerObservador) {
      detenerSincronizacion = null
    }
  }
}

export function detenerSincronizacionIdioma() {
  detenerSincronizacion?.()
  detenerSincronizacion = null
}
