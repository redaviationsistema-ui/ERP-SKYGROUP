import { duracionMovimiento } from '@/compartido/composables/useMovimientoReducido'
import { watch } from 'vue'
import { useAlmacenPreferencias } from '@/almacenes/preferencias.almacen'
import { aplicarDensidad } from '@/compartido/utilidades/densidades'
import { aplicarTema, obtenerTemaDelSistema, resolverTema } from '@/compartido/utilidades/temas'

const CONSULTA_TEMA_OSCURO = '(prefers-color-scheme: dark)'

let detenerSincronizacionActiva = null

/**
 * Observa las preferencias de Pinia y aplica sus clases visuales al documento.
 * @param {import('pinia').Pinia} pinia
 * @returns {() => void} Función idempotente para detener esta sincronización.
 */
export function sincronizarPreferenciasVisuales(pinia) {
  detenerSincronizacionVisual()

  const preferencias = useAlmacenPreferencias(pinia)
  const detenerObservadores = []

  let mediaQueryList = null
  let listenerSistema = null
  let retirarListenerSistema = null
  let activa = true
  let temporizadorTema
  let temaAnterior
  const raiz = typeof document === 'undefined' ? null : document.documentElement

  function cambiarTemaEfectivo(tema) {
    if (temaAnterior === tema) return
    const duracion = temaAnterior ? duracionMovimiento('--movimiento-medio') : 0
    if (duracion && raiz) {
      clearTimeout(temporizadorTema)
      raiz.classList.add('erp-tema-en-transicion')
      temporizadorTema = setTimeout(() => raiz.classList.remove('erp-tema-en-transicion'), duracion)
    }
    aplicarTema(tema)
    temaAnterior = tema
  }

  function retirarListenerAutomatico() {
    if (mediaQueryList && listenerSistema && retirarListenerSistema) {
      try {
        retirarListenerSistema(mediaQueryList, listenerSistema)
      } catch {
        // La limpieza debe seguir siendo segura si el entorno ya no acepta cambios.
      }
    }

    mediaQueryList = null
    listenerSistema = null
    retirarListenerSistema = null
  }

  function actualizarTemaAutomatico(evento) {
    if (preferencias.tema !== 'automatico') return

    const sistemaOscuro = typeof evento?.matches === 'boolean'
      ? evento.matches
      : mediaQueryList?.matches ?? obtenerTemaDelSistema()

    cambiarTemaEfectivo(resolverTema(preferencias.tema, sistemaOscuro))
  }

  function sincronizarTema(temaPreferido) {
    if (temaPreferido !== 'automatico') {
      retirarListenerAutomatico()
      cambiarTemaEfectivo(resolverTema(temaPreferido))
      return
    }

    if (mediaQueryList) {
      actualizarTemaAutomatico()
      return
    }

    let consulta = null
    try {
      if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
        consulta = window.matchMedia(CONSULTA_TEMA_OSCURO)
      }
    } catch {
      consulta = null
    }

    if (!consulta) {
      cambiarTemaEfectivo(resolverTema(temaPreferido, obtenerTemaDelSistema()))
      return
    }

    mediaQueryList = consulta
    cambiarTemaEfectivo(resolverTema(temaPreferido, consulta.matches === true))

    if (
      typeof consulta.addEventListener === 'function' &&
      typeof consulta.removeEventListener === 'function'
    ) {
      listenerSistema = (evento) => actualizarTemaAutomatico(evento)
      retirarListenerSistema = (media, listener) => media.removeEventListener('change', listener)
    }

    if (listenerSistema && retirarListenerSistema) {
      try {
        consulta.addEventListener('change', listenerSistema)
      } catch {
        listenerSistema = null
        retirarListenerSistema = null
        mediaQueryList = null
      }
    } else {
      mediaQueryList = null
    }
  }

  function detenerEstaSincronizacion() {
    if (!activa) return
    activa = false
    clearTimeout(temporizadorTema)
    if (temporizadorTema) raiz?.classList.remove('erp-tema-en-transicion')

    detenerObservadores.splice(0).forEach((detener) => detener())
    retirarListenerAutomatico()

    if (detenerSincronizacionActiva === detenerEstaSincronizacion) {
      detenerSincronizacionActiva = null
    }
  }

  detenerSincronizacionActiva = detenerEstaSincronizacion

  detenerObservadores.push(
    watch(
      () => preferencias.tema,
      sincronizarTema,
      { immediate: true, flush: 'sync' },
    ),
    watch(
      () => preferencias.densidad,
      (densidad) => aplicarDensidad(densidad),
      { immediate: true, flush: 'sync' },
    ),
  )

  return detenerEstaSincronizacion
}

/** Detiene de forma idempotente la sincronización visual actualmente activa. */
export function detenerSincronizacionVisual() {
  detenerSincronizacionActiva?.()
}
