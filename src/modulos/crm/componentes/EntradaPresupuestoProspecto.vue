<script setup>
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import EntradaMoneda from '@/compartido/componentes/formularios/EntradaMoneda.vue'

const propiedades = defineProps({
  id: { type: String, required: true },
  etiqueta: { type: String, required: true },
  claveEtiquetaMoneda: { type: String, default: 'crm.prospectos.campos.moneda' },
  claveAyuda: { type: String, default: 'crm.prospectos.presupuesto.indicarMoneda' },
  nombreCampo: { type: String, default: 'presupuestoEstimado.valor' },
  valor: { type: Object, default: null },
  deshabilitado: Boolean,
  soloLectura: Boolean,
})
const emitir = defineEmits(['actualizar', 'tocar'])
const { t } = useI18n()
const moneda = ref(propiedades.valor?.moneda ?? '')
watch(() => propiedades.valor?.moneda, (valor) => { moneda.value = valor ?? '' })
const monedaValida = computed(() => /^[A-Z]{3}$/.test(moneda.value))

function actualizarImporte(valor) {
  emitir('actualizar', valor == null ? null : { valor, moneda: moneda.value })
}
function actualizarMoneda(evento) {
  moneda.value = evento.target.value.toUpperCase().slice(0, 3)
  if (propiedades.valor?.valor && monedaValida.value) emitir('actualizar', { valor: propiedades.valor.valor, moneda: moneda.value })
}
</script>

<template>
  <div class="presupuesto-prospecto">
    <label :for="`${id}-moneda`">{{ t(claveEtiquetaMoneda) }}</label>
    <input :id="`${id}-moneda`" :value="moneda" maxlength="3" autocomplete="off" :disabled="deshabilitado || soloLectura" :readonly="soloLectura" :aria-label="t(claveEtiquetaMoneda)" @input="actualizarMoneda" @blur="emitir('tocar')">
    <EntradaMoneda v-if="monedaValida" :id="id" :etiqueta="etiqueta" :nombre-campo="nombreCampo" :moneda="moneda" :precision="20" :model-value="valor?.valor ?? null" :deshabilitado="deshabilitado" :solo-lectura="soloLectura" @update:model-value="actualizarImporte" @blur="emitir('tocar')" />
    <p v-else class="presupuesto-prospecto__ayuda">{{ t(claveAyuda) }}</p>
  </div>
</template>

<style scoped>
.presupuesto-prospecto { display: grid; grid-template-columns: minmax(5rem, 7rem) minmax(0, 1fr); gap: var(--erp-espacio-2); align-items: end; }
.presupuesto-prospecto > label { grid-column: 1 / -1; }
.presupuesto-prospecto > input { min-height: var(--erp-altura-campo); width: 100%; border: 1px solid var(--erp-color-borde-control); border-radius: var(--erp-radio-md); padding-inline: var(--erp-espacio-3); background: var(--erp-color-superficie); color: var(--erp-color-texto); text-transform: uppercase; }
.presupuesto-prospecto__ayuda { grid-column: 2; margin: 0; color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-sm); }
</style>
