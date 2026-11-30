import { computed, unref } from 'vue'
import { usePreferencias } from '@/compartido/composables/usePreferencias'
import { useContextoEmpresarial } from '@/compartido/composables/useContextoEmpresarial'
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
  const contexto = useContextoEmpresarial()
  const idioma = computed(() => unref(preferencias.idioma))
  const monedaActiva = computed(() => unref(contexto.monedaActiva))
  const zonaHorariaActiva = computed(() => unref(contexto.zonaHorariaActiva))

  function formatearNumero(valor) { return formatoNumero(valor, idioma.value) }
  function formatearEntero(valor) { return formatoEntero(valor, idioma.value) }
  function formatearDecimal(valor, decimales = 2) { return formatoDecimal(valor, idioma.value, decimales) }
  function formatearMoneda(valor, moneda = monedaActiva.value) {
    return moneda ? formatoMoneda(valor, moneda, idioma.value) : '—'
  }
  function formatearPorcentaje(valor) { return formatoPorcentaje(valor, idioma.value) }
  function formatearFecha(valor, estilo = 'medium') { return formatoFecha(valor, idioma.value, estilo) }
  function formatearFechaCorta(valor) { return formatoFechaCorta(valor, idioma.value) }
  function formatearFechaLarga(valor) { return formatoFechaLarga(valor, idioma.value) }
  function formatearHora(valor, zonaHoraria = zonaHorariaActiva.value || 'UTC', estilo = 'short') { return formatoHora(valor, idioma.value, zonaHoraria, estilo) }
  function formatearFechaHora(valor, zonaHoraria = zonaHorariaActiva.value || 'UTC', estiloFecha = 'medium', estiloHora = 'short') {
    return formatoFechaHora(valor, idioma.value, zonaHoraria, estiloFecha, estiloHora)
  }
  function formatearHoraCalendario(valor, incluirSegundos = false) {
    return formatoHoraCalendario(valor, idioma.value, incluirSegundos)
  }

  return {
    idioma,
    monedaActiva,
    zonaHorariaActiva,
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
