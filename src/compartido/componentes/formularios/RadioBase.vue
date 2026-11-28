<script setup>
import { computed } from 'vue'
import RadioButton from 'primevue/radiobutton'
import CampoBase from './CampoBase.vue'
import { crearPropiedadesCampo, extraerPropiedadesCampo, obtenerValorCampo } from '@/compartido/contratos/formularios.contratos'

defineOptions({ inheritAttrs: false })
const propiedades = defineProps({ ...crearPropiedadesCampo(), modelValue: { type: [String, Number, Boolean, Object], default: null }, opciones: { type: Array, default: () => [] }, campoEtiqueta: { type: String, default: 'etiqueta' }, campoValor: { type: String, default: 'valor' }, campoDeshabilitado: { type: String, default: 'deshabilitado' }, orientacion: { type: String, default: 'vertical', validator: (valor) => ['vertical', 'horizontal'].includes(valor) } })
const emitir = defineEmits(['update:modelValue', 'change'])
const propiedadesCampo = computed(() => extraerPropiedadesCampo(propiedades))

function claveOpcion(opcion, indice) {
  const valor = obtenerValorCampo(opcion, propiedades.campoValor)
  return typeof valor === 'object' ? indice : `${typeof valor}:${String(valor)}`
}
</script>

<template>
  <CampoBase v-bind="{ ...propiedadesCampo, grupo: true }" v-slot="campo">
    <div class="radio-base" :class="`radio-base--${orientacion}`" role="radiogroup" :aria-labelledby="campo.etiquetaId" :aria-describedby="campo.describedBy" :aria-required="campo.required">
      <div v-for="(opcion, indice) in opciones" :key="claveOpcion(opcion, indice)" class="radio-base__opcion">
        <RadioButton v-bind="$attrs" :input-id="`${campo.id}-opcion-${indice}`" :name="campo.id" :model-value="modelValue" :value="obtenerValorCampo(opcion, campoValor)"
          :disabled="campo.disabled || Boolean(obtenerValorCampo(opcion, campoDeshabilitado))" :readonly="campo.readonly" :invalid="campo.invalid" :aria-invalid="campo.invalid ? 'true' : undefined" :aria-describedby="campo.describedBy"
          :required="campo.required && indice === 0" @update:model-value="(valor) => { emitir('update:modelValue', valor); emitir('change', valor) }" />
        <label :for="`${campo.id}-opcion-${indice}`">{{ obtenerValorCampo(opcion, campoEtiqueta) }}</label>
      </div>
    </div>
  </CampoBase>
</template>

<style scoped>
.radio-base { display: flex; gap: var(--erp-espacio-3) var(--erp-espacio-5); }
.radio-base--vertical { flex-direction: column; }
.radio-base--horizontal { flex-flow: row wrap; }
.radio-base__opcion { display: flex; min-height: var(--erp-altura-campo); align-items: center; gap: var(--erp-espacio-2); }
.radio-base__opcion label { cursor: pointer; color: var(--erp-color-texto); }
@media (pointer: coarse) { .radio-base__opcion { min-height: max(var(--erp-altura-campo), 44px); } }
</style>
