<script setup>
import { computed, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import ProgressBar from 'primevue/progressbar'
import { VARIANTES_COMPONENTES } from '../../contratos/componentes.contratos'

const propiedades = defineProps({
  circular: Boolean,
  valor: Number,
  total: { type: Number, default: 100 },
  indeterminado: Boolean,
  mostrarPorcentaje: { type: Boolean, default: true },
  mensaje: String,
  variante: { type: String, default: 'primario', validator: (valor) => VARIANTES_COMPONENTES.includes(valor) },
})
const { t, n } = useI18n()
const etiqueta = useId()

const porcentaje = computed(() => {
  if (propiedades.indeterminado || !Number.isFinite(propiedades.valor) || !Number.isFinite(propiedades.total) || propiedades.total <= 0) return null
  const valor = Math.min(propiedades.total, Math.max(0, propiedades.valor))
  return valor / propiedades.total * 100
})
</script>

<template>
  <div class="progreso-base" :class="'progreso-base--' + variante">
    <div v-if="mensaje || (mostrarPorcentaje && porcentaje !== null)" class="progreso-base__etiquetas">
      <span v-if="mensaje" :id="etiqueta">{{ mensaje }}</span>
      <span v-if="mostrarPorcentaje && porcentaje !== null" aria-hidden="true" class="progreso-base__porcentaje">
        {{ n(porcentaje / 100, { style: 'percent', maximumFractionDigits: 1 }) }}
      </span>
    </div>
    <svg v-if="circular && porcentaje !== null" class="erp-progreso-circular" viewBox="0 0 36 36"
      role="progressbar" :aria-valuenow="porcentaje" aria-valuemin="0" aria-valuemax="100"
      :aria-labelledby="mensaje ? etiqueta : undefined" :aria-label="mensaje ? undefined : t('estados.procesando')">
      <circle cx="18" cy="18" r="15" pathLength="100" />
      <circle cx="18" cy="18" r="15" pathLength="100" stroke-dasharray="100"
        :stroke-dashoffset="100 - porcentaje" transform="rotate(-90 18 18)" />
    </svg>
    <ProgressBar v-else
      :mode="porcentaje === null ? 'indeterminate' : 'determinate'"
      :value="porcentaje"
      :show-value="false"
      :pt="{
        root: { class: 'progreso-base__barra', 'aria-labelledby': mensaje ? etiqueta : undefined, 'aria-label': mensaje ? undefined : t('estados.procesando') },
        value: { class: 'progreso-base__valor' },
      }"
    />
  </div>
</template>

<style scoped>
.progreso-base { display: grid; gap: var(--erp-espacio-1); min-width: 0; }
.progreso-base__etiquetas { display: flex; flex-wrap: wrap; justify-content: space-between; gap: var(--erp-espacio-2); font-size: var(--erp-texto-sm); overflow-wrap: anywhere; }
.progreso-base__porcentaje { margin-inline-start: auto; font-variant-numeric: tabular-nums; }
.progreso-base__barra { height: calc(var(--erp-altura-campo) / 4); }
.progreso-base--exito { --color-progreso: var(--erp-color-correcto); }
.progreso-base--informacion { --color-progreso: var(--erp-color-informacion); }
.progreso-base--advertencia { --color-progreso: var(--erp-color-advertencia); }
.progreso-base--peligro { --color-progreso: var(--erp-color-error); }
.progreso-base--neutro, .progreso-base--secundario { --color-progreso: var(--erp-color-secundario); }
.progreso-base__barra { --p-progressbar-value-background: var(--color-progreso, var(--erp-color-primario)); }
@media (prefers-reduced-motion: reduce) {
  .progreso-base__barra :deep(.progreso-base__valor) { transition: none; }
  .progreso-base__barra :deep(.progreso-base__valor[data-p~="indeterminate"]) { animation: none; width: 100%; opacity: 0.45; }
  .progreso-base__barra :deep(.progreso-base__valor::before),
  .progreso-base__barra :deep(.progreso-base__valor::after) { animation: none; }
}
.erp-progreso-circular { inline-size: 2.75rem; fill: none; stroke-width: 3; }
.erp-progreso-circular circle:first-child { stroke: var(--erp-color-borde); }
.erp-progreso-circular circle:last-child { stroke: var(--color-progreso, var(--erp-color-primario)); }
</style>
