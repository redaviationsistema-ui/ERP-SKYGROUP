import { computed, readonly, ref, watch } from 'vue'
import { useContextoEmpresarial } from '@/compartido/composables/useContextoEmpresarial'
import { COMPARATIVA_PREDETERMINADA_PANEL, PERIODO_PREDETERMINADO_PANEL } from '../configuraciones/periodos-panel.configuracion'
import { validarFiltrosPanel } from '../contratos/periodos-panel.contratos'
import { obtenerRangoMesActual, resolverPeriodoPanel } from '../utilidades/resolverPeriodoPanel'

function clonar(valor) { return { ...valor } }

export function useFiltrosPanel() {
  const contexto = useContextoEmpresarial()
  const zonaHoraria = computed(() => contexto.existeContextoConfirmado.value
    ? contexto.zonaHorariaActiva.value || null
    : null)
  const ahora = ref(new Date())

  function crearPredeterminados(zona) {
    return {
      periodoId: PERIODO_PREDETERMINADO_PANEL,
      fechaInicial: zona ? obtenerRangoMesActual(zona, ahora.value).fechaInicial : null,
      fechaFinal: zona ? obtenerRangoMesActual(zona, ahora.value).fechaFinal : null,
      comparativa: COMPARATIVA_PREDETERMINADA_PANEL,
    }
  }

  const borrador = ref(crearPredeterminados(zonaHoraria.value))
  const aplicados = ref(clonar(borrador.value))

  function resolver(snapshot) {
    if (!zonaHoraria.value) return { success: false, code: 'sin-contexto' }
    return resolverPeriodoPanel({ ...snapshot, zonaHoraria: zonaHoraria.value, ahora: ahora.value })
  }

  const validacion = computed(() => {
    if (!zonaHoraria.value) return { success: false, code: 'sin-contexto' }
    const filtros = validarFiltrosPanel({ ...borrador.value, zonaHoraria: zonaHoraria.value })
    if (!filtros.success) return filtros
    return resolver(borrador.value)
  })
  const periodoAplicado = computed(() => {
    const resultado = resolver(aplicados.value)
    return resultado.success ? resultado.data : null
  })
  const hayCambiosPendientes = computed(() => JSON.stringify(borrador.value) !== JSON.stringify(aplicados.value))
  const puedeRestablecer = computed(() => {
    const predeterminados = crearPredeterminados(zonaHoraria.value)
    const esPredeterminado = (filtros) => filtros.periodoId === predeterminados.periodoId
      && filtros.comparativa === predeterminados.comparativa
      && (filtros.periodoId !== 'personalizado'
        || filtros.fechaInicial === predeterminados.fechaInicial && filtros.fechaFinal === predeterminados.fechaFinal)
    return !esPredeterminado(borrador.value) || !esPredeterminado(aplicados.value)
  })
  const resumenAplicado = computed(() => periodoAplicado.value)

  function cambiarPeriodo(periodoId) {
    if (periodoId === 'personalizado' && borrador.value.periodoId !== 'personalizado' && zonaHoraria.value) {
      const rango = obtenerRangoMesActual(zonaHoraria.value, ahora.value)
      borrador.value = { ...borrador.value, periodoId, ...rango }
      return
    }
    borrador.value = { ...borrador.value, periodoId }
  }

  function cambiarRango(cambio = {}) {
    borrador.value = { ...borrador.value, ...cambio, periodoId: 'personalizado' }
  }

  function cambiarComparativa(comparativa) {
    borrador.value = { ...borrador.value, comparativa }
  }

  function validarFiltros() {
    if (!zonaHoraria.value) return { success: false, code: 'sin-contexto' }
    const filtros = validarFiltrosPanel({ ...borrador.value, zonaHoraria: zonaHoraria.value })
    return filtros.success ? resolver(borrador.value) : filtros
  }

  function aplicarFiltros() {
    const resultado = validarFiltros()
    if (!resultado.success) return resultado
    aplicados.value = clonar(borrador.value)
    return { success: true, data: resultado.data }
  }

  function restablecerFiltros() {
    borrador.value = crearPredeterminados(zonaHoraria.value)
    return aplicarFiltros()
  }

  function actualizarFechaActual() {
    ahora.value = new Date()
    return periodoAplicado.value
  }

  watch(zonaHoraria, (actual, anterior) => {
    if (actual === anterior) return
    ahora.value = new Date()
    borrador.value = crearPredeterminados(actual)
    aplicados.value = clonar(borrador.value)
  }, { flush: 'sync' })

  return {
    borrador: readonly(borrador),
    aplicados: readonly(aplicados),
    zonaHoraria,
    validacion,
    periodoAplicado,
    resumenAplicado,
    hayCambiosPendientes,
    puedeRestablecer,
    seleccionarPeriodo: cambiarPeriodo,
    cambiarRango,
    seleccionarComparativa: cambiarComparativa,
    validarFiltros,
    aplicarFiltros,
    restablecerFiltros,
    actualizarFechaActual,
  }
}
