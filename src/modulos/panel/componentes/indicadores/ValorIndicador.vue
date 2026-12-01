<script setup>
import { useContadorAnimado } from '@/compartido/composables/useContadorAnimado'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useFormatosRegionales } from '@/compartido/composables/useFormatosRegionales'
import { presentarValorIndicador } from '../../utilidades/presentarIndicador'

const propiedades = defineProps({
  animado: Boolean,
  valor: { type: [Number, String], default: null },
  tipo: { type: String, default: 'numerico' },
  unidad: { type: String, default: null },
  moneda: { type: String, default: null },
  convencionPorcentual: { type: String, default: null },
  estado: { type: String, default: 'disponible' },
})

const formatos = useFormatosRegionales()
const { t, te } = useI18n({ useScope: 'global' })
const presentacion = computed(() => presentarValorIndicador({ ...propiedades, formatos }))
const valorVisible = useContadorAnimado(() => propiedades.valor,
  () => [propiedades.tipo, propiedades.moneda, propiedades.convencionPorcentual, formatos.idioma.value].join('|'),
  () => propiedades.animado)
const textoVisible = computed(() => presentarValorIndicador({ ...propiedades, valor: valorVisible.value, formatos }).texto)
const textoUnidad = computed(() => {
  if (!presentacion.value.unidad || propiedades.tipo === 'monetario') return ''
  const clave = `panel.kpi.${presentacion.value.unidad}`
  return te(clave) ? t(clave) : presentacion.value.unidad
})
const textoAlternativo = computed(() => presentacion.value.estado === 'invalido'
  ? t('panel.kpi.valorInvalido')
  : t('panel.kpi.valorNoDisponible'))
</script>

<template>
  <div
    class="valor-indicador"
    :class="{ 'valor-indicador--vacio': presentacion.estado !== 'disponible' }"
    :data-testid="`valor-indicador-${estado}`"
    :data-estado-valor="presentacion.estado"
    aria-live="polite"
  >
    <span v-if="presentacion.estado === 'disponible'" class="valor-indicador__valor">
      <span aria-hidden="true">{{ textoVisible }}</span><span class="sr-only">{{ presentacion.texto }}</span>
    </span>
    <span v-else class="valor-indicador__ausente">{{ textoAlternativo }}</span>
    <span v-if="textoUnidad" class="valor-indicador__unidad">{{ textoUnidad }}</span>
  </div>
</template>

<style scoped>
.valor-indicador { display: flex; min-width: 0; flex-wrap: wrap; align-items: baseline; gap: var(--erp-espacio-2); }
.valor-indicador__valor { max-width: 100%; color: var(--erp-color-texto); font-size: clamp(var(--erp-texto-xl), 2.2vw, var(--erp-texto-2xl)); font-weight: 700; line-height: 1.2; overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }
.valor-indicador__unidad, .valor-indicador__ausente { color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-sm); overflow-wrap: anywhere; }
.valor-indicador--vacio .valor-indicador__ausente { font-style: italic; }
</style>
