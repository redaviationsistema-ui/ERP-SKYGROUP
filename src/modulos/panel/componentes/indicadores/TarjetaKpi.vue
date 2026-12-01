<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useFormatosRegionales } from '@/compartido/composables/useFormatosRegionales'
import WidgetPanel from '../WidgetPanel.vue'
import ValorIndicador from './ValorIndicador.vue'
import VariacionIndicador from './VariacionIndicador.vue'
import { presentarIndicador } from '../../utilidades/presentarIndicador'

const propiedades = defineProps({
  compacto: Boolean,
  configuracion: { type: Object, required: true },
  indicador: { type: Object, default: null },
  estadoCarga: { type: String, default: 'inactivo' },
  error: { type: Object, default: null },
  actualizadoEn: { type: [String, Number, Date], default: null },
})

const { t } = useI18n({ useScope: 'global' })
const formatos = useFormatosRegionales()
const indicadorPresentado = computed(() => propiedades.indicador ? presentarIndicador(propiedades.indicador) : null)
const estado = computed(() => {
  if (propiedades.estadoCarga === 'cargando') return 'cargando'
  if (propiedades.estadoCarga === 'error') return 'error'
  if (!indicadorPresentado.value) return 'noDisponible'
  if (indicadorPresentado.value.estado === 'noAutorizado' || indicadorPresentado.value.estado === 'noDisponible') return 'noDisponible'
  if (indicadorPresentado.value.estado === 'invalido' || indicadorPresentado.value.valor?.estado === 'invalido') return 'error'
  if (indicadorPresentado.value.valor?.estado === 'vacio') return 'vacio'
  return 'disponible'
})
const actualizado = computed(() => indicadorPresentado.value?.indicador?.actualizadoEn || propiedades.actualizadoEn)
const actualizadoFormateado = computed(() => actualizado.value ? formatos.formatearFechaHora(actualizado.value) : null)
const periodoComparativo = computed(() => indicadorPresentado.value?.indicador?.periodo?.periodoComparativo ?? null)
const monedaNoCompatible = computed(() => !indicadorPresentado.value?.monedasCompatibles)
</script>

<template>
  <WidgetPanel
    :compacto="compacto"
    :titulo="t(configuracion.claveTitulo)"
    :descripcion="t(configuracion.claveDescripcion)"
    :icono="configuracion.icono"
    :estado="estado"
    :error="error"
    :requisitos-autorizacion="configuracion.requisitosAutorizacion"
    :indicador-disponible="estado === 'disponible'"
    :estado-indicador="estado"
    :identificador-widget="configuracion.widgetId"
    tipo-widget="indicador"
    :identificador-kpi="configuracion.widgetId"
  >
    <template v-if="estado === 'disponible' && indicadorPresentado?.indicador">
      <ValorIndicador
        animado
        :valor="indicadorPresentado.indicador.valor"
        :tipo="indicadorPresentado.indicador.tipo"
        :unidad="indicadorPresentado.indicador.unidad || configuracion.unidad"
        :moneda="indicadorPresentado.indicador.moneda || null"
        :convencion-porcentual="indicadorPresentado.indicador.convencionPorcentual"
      />
      <VariacionIndicador
        :compacto="compacto"
        :variacion-absoluta="monedaNoCompatible ? null : indicadorPresentado.indicador.variacionAbsoluta"
        :variacion-porcentual="monedaNoCompatible ? null : indicadorPresentado.indicador.variacionPorcentual"
        :valor-periodo-anterior="monedaNoCompatible ? null : indicadorPresentado.indicador.valorPeriodoAnterior"
        :convencion-porcentual="indicadorPresentado.indicador.convencionPorcentual"
        :tipo="indicadorPresentado.indicador.tipo"
        :unidad="indicadorPresentado.indicador.unidad || configuracion.unidad"
        :moneda="indicadorPresentado.indicador.moneda || null"
        :moneda-periodo-anterior="indicadorPresentado.indicador.monedaPeriodoAnterior || null"
        :moneda-variacion="indicadorPresentado.indicador.monedaVariacion || null"
        :periodo-comparativo="periodoComparativo"
        :interpretacion="configuracion.interpretacionVariacion || 'neutral'"
      />
      <p v-if="actualizado && !compacto" class="tarjeta-kpi__actualizado">
        {{ t('panel.kpi.actualizadoEn') }}: {{ actualizadoFormateado }}
      </p>
    </template>
    <template v-else-if="estado === 'vacio'">
      <p class="tarjeta-kpi__sin-valor">{{ t('panel.kpi.valorNoDisponible') }}</p>
    </template>
  </WidgetPanel>
</template>

<style scoped>
.tarjeta-kpi__actualizado, .tarjeta-kpi__sin-valor { margin: 0; color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-xs); overflow-wrap: anywhere; }
</style>
