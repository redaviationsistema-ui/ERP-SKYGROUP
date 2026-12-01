<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import IconoBase from '@/compartido/componentes/iconografia/IconoBase.vue'
import { useFormatosRegionales } from '@/compartido/composables/useFormatosRegionales'
import { compararDecimalCero, obtenerDireccionVariacion, presentarPeriodoComparativo, presentarValorIndicador } from '../../utilidades/presentarIndicador'

const propiedades = defineProps({
  compacto: Boolean,
  variacionAbsoluta: { type: [Number, String], default: null },
  variacionPorcentual: { type: [Number, String], default: null },
  valorPeriodoAnterior: { type: [Number, String], default: null },
  convencionPorcentual: { type: String, default: null },
  tipo: { type: String, default: 'numerico' },
  unidad: { type: String, default: null },
  moneda: { type: String, default: null },
  monedaPeriodoAnterior: { type: String, default: null },
  monedaVariacion: { type: String, default: null },
  periodoComparativo: { type: Object, default: null },
  interpretacion: { type: String, default: 'neutral', validator: (valor) => ['neutral', 'alAumentar', 'alDisminuir'].includes(valor) },
})

const formatos = useFormatosRegionales()
const { t } = useI18n({ useScope: 'global' })
const monedasCompatibles = computed(() => (!propiedades.monedaPeriodoAnterior || propiedades.monedaPeriodoAnterior === propiedades.moneda)
  && (!propiedades.monedaVariacion || propiedades.monedaVariacion === propiedades.moneda))
const direccion = computed(() => obtenerDireccionVariacion(propiedades.variacionAbsoluta, propiedades.variacionPorcentual))
const icono = computed(() => direccion.value > 0 ? 'indicadores.aumento' : direccion.value < 0 ? 'indicadores.disminucion' : 'indicadores.neutral')
const etiquetaDireccion = computed(() => direccion.value > 0 ? t('panel.kpi.aumento')
  : direccion.value < 0 ? t('panel.kpi.disminucion') : t('panel.kpi.sinCambio'))
const tono = computed(() => {
  if (propiedades.interpretacion === 'neutral' || direccion.value === 0 || direccion.value === null) return 'neutral'
  const favorable = propiedades.interpretacion === 'alAumentar' ? direccion.value > 0 : direccion.value < 0
  return favorable ? 'favorable' : 'desfavorable'
})
const variacionAbsoluta = computed(() => presentarValorIndicador({
  valor: propiedades.variacionAbsoluta,
  tipo: propiedades.tipo,
  unidad: propiedades.unidad,
  moneda: propiedades.monedaVariacion || propiedades.moneda,
  formatos,
}))
const variacionPorcentual = computed(() => presentarValorIndicador({
  valor: propiedades.variacionPorcentual,
  tipo: 'porcentual',
  convencionPorcentual: propiedades.convencionPorcentual,
  formatos,
}))
const valorAnterior = computed(() => presentarValorIndicador({
  valor: propiedades.valorPeriodoAnterior,
  tipo: propiedades.tipo,
  unidad: propiedades.unidad,
  moneda: propiedades.monedaPeriodoAnterior || propiedades.moneda,
  formatos,
}))
const periodo = computed(() => presentarPeriodoComparativo(propiedades.periodoComparativo, formatos))
const periodoAnteriorCero = computed(() => compararDecimalCero(propiedades.valorPeriodoAnterior) === 0)
const hayVariacion = computed(() => propiedades.variacionAbsoluta !== null && propiedades.variacionAbsoluta !== undefined
  || propiedades.variacionPorcentual !== null && propiedades.variacionPorcentual !== undefined)
</script>

<template>
  <div
    class="variacion-indicador"
    :class="[`variacion-indicador--${tono}`, { 'variacion-indicador--incompatible': !monedasCompatibles }]"
    role="group"
    :aria-label="`${t('panel.kpi.variacion')}: ${monedasCompatibles && hayVariacion ? etiquetaDireccion : t('panel.kpi.sinComparativa')}`"
    data-testid="variacion-indicador"
  >
    <template v-if="!monedasCompatibles">
      <IconoBase nombre="estados.informacion" :tamano="16" />
      <span>{{ t('panel.kpi.monedasIncompatibles') }}</span>
    </template>
    <template v-else-if="hayVariacion">
      <IconoBase :nombre="icono" :tamano="16" />
      <span class="variacion-indicador__etiqueta">{{ etiquetaDireccion }}</span>
      <span v-if="variacionAbsoluta.estado === 'disponible'" class="variacion-indicador__valor" :aria-label="t('panel.kpi.variacionAbsoluta')">
        {{ variacionAbsoluta.texto }}
      </span>
      <span v-if="propiedades.variacionPorcentual !== null && propiedades.variacionPorcentual !== undefined" class="variacion-indicador__porcentaje" :aria-label="t('panel.kpi.variacionPorcentual')">
        {{ variacionPorcentual.estado === 'disponible' ? variacionPorcentual.texto : t('panel.kpi.porcentajeInvalido') }}
      </span>
      <span v-else-if="periodoAnteriorCero" class="variacion-indicador__porcentaje">{{ t('panel.kpi.porcentajeInvalido') }}</span>
      <span v-if="!compacto && tono === 'neutral'" class="variacion-indicador__interpretacion">{{ t('panel.kpi.interpretacionNeutral') }}</span>
      <span v-if="!compacto && valorAnterior.estado === 'disponible'" class="variacion-indicador__valor-anterior">
        {{ t('panel.kpi.valorPeriodoAnterior') }}: {{ valorAnterior.texto }}
      </span>
    </template>
    <template v-else>
      <IconoBase nombre="estados.informacion" :tamano="16" />
      <span>{{ t('panel.kpi.sinComparativa') }}</span>
    </template>
    <details v-if="compacto && monedasCompatibles && hayVariacion && (periodo || valorAnterior.estado === 'disponible' || tono === 'neutral')" class="variacion-indicador__detalle">
      <summary>{{ t('panel.kpi.detalleComparativo') }}</summary>
      <p v-if="tono === 'neutral'" class="erp-detalle-fila">{{ t('panel.kpi.interpretacionNeutral') }}</p>
      <p v-if="valorAnterior.estado === 'disponible'">{{ t('panel.kpi.valorPeriodoAnterior') }} {{ valorAnterior.texto }}</p>
      <p v-if="periodo">{{ t('panel.kpi.periodoAnterior') }} {{ periodo }}</p>
    </details>
    <span v-if="!compacto && periodo" class="variacion-indicador__periodo">
      {{ t('panel.kpi.periodoAnterior') }}: {{ periodo }}
    </span>
  </div>
</template>

<style scoped>
.variacion-indicador { display: flex; min-width: 0; flex-wrap: wrap; align-items: center; gap: var(--erp-espacio-1) var(--erp-espacio-2); color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-xs); overflow-wrap: anywhere; }
.variacion-indicador--favorable { color: var(--erp-color-correcto); }
.variacion-indicador--desfavorable { color: var(--erp-color-error); }
.variacion-indicador--neutral, .variacion-indicador--incompatible { color: var(--erp-color-texto-secundario); }
.variacion-indicador__etiqueta, .variacion-indicador__valor, .variacion-indicador__porcentaje { font-weight: 600; font-variant-numeric: tabular-nums; }
.variacion-indicador__interpretacion, .variacion-indicador__periodo, .variacion-indicador__valor-anterior { flex-basis: 100%; color: var(--erp-color-texto-secundario); }
.variacion-indicador__detalle { flex-basis: 100%; }
.variacion-indicador__detalle summary { cursor: pointer; }
.variacion-indicador__detalle p { margin: .25rem 0 0; }
</style>
