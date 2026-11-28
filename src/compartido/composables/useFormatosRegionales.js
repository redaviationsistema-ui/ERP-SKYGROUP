import { computed, unref } from 'vue'
import { usePreferencias } from '@/compartido/composables/usePreferencias'
import {
  formatearNumero as formatoNumero,
  formatearEntero as formatoEntero,
  formatearDecimal as formatoDecimal,
  formatearMoneda as formatoMoneda,
  formatearPorcentaje as formatoPorcentaje,
  formatearFecha as formatoFecha,
  formatearFechaCorta as formatoFechaCorta,
  formatearFechaLarga as formatoFechaLarga,
  formatearHora as formatoHora,
  formatearFechaHora as formatoFechaHora,
  formatearHoraCalendario as formatoHoraCalendario,
  esZonaHorariaValida,
} from '@/compartido/utilidades/formatos-regionales'

export function useFormatosRegionales() {
  const preferencias = usePreferencias()
  const idioma = computed(() => unref(preferencias.idioma))

  function formatearNumero(valor) { return formatoNumero(valor, idioma.value) }
  function formatearEntero(valor) { return formatoEntero(valor, idioma.value) }
  function formatearDecimal(valor, decimales = 2) { return formatoDecimal(valor, idioma.value, decimales) }
  function formatearMoneda(valor, moneda) { return formatoMoneda(valor, moneda, idioma.value) }
  function formatearPorcentaje(valor) { return formatoPorcentaje(valor, idioma.value) }
  function formatearFecha(valor, estilo = 'medium') { return formatoFecha(valor, idioma.value, estilo) }
  function formatearFechaCorta(valor) { return formatoFechaCorta(valor, idioma.value) }
  function formatearFechaLarga(valor) { return formatoFechaLarga(valor, idioma.value) }
  function formatearHora(valor, zonaHoraria = 'UTC', estilo = 'short') { return formatoHora(valor, idioma.value, zonaHoraria, estilo) }
  function formatearFechaHora(valor, zonaHoraria = 'UTC', estiloFecha = 'medium', estiloHora = 'short') {
    return formatoFechaHora(valor, idioma.value, zonaHoraria, estiloFecha, estiloHora)
  }
  function formatearHoraCalendario(valor, incluirSegundos = false) {
    return formatoHoraCalendario(valor, idioma.value, incluirSegundos)
  }

  return {
    idioma,
    formatearNumero,
    formatearEntero,
    formatearDecimal,
    formatearMoneda,
    formatearPorcentaje,
    formatearFecha,
    formatearFechaCorta,
    formatearFechaLarga,
    formatearHora,
    formatearFechaHora,
    formatearHoraCalendario,
    esZonaHorariaValida,
  }
}
