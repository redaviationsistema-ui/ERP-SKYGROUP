<script setup>
import { computed } from 'vue'
import Checkbox from 'primevue/checkbox'
import CampoBase from './CampoBase.vue'
import { crearPropiedadesCampo, extraerPropiedadesCampo } from '@/compartido/contratos/formularios.contratos'

defineOptions({ inheritAttrs: false })
const propiedades = defineProps({ ...crearPropiedadesCampo(), modelValue: { type: Boolean, default: false } })
const emitir = defineEmits(['update:modelValue', 'change', 'focus', 'blur'])
const propiedadesCampo = computed(() => extraerPropiedadesCampo(propiedades))
function actualizar(valor) { const booleano = Boolean(valor); emitir('update:modelValue', booleano); emitir('change', booleano) }
</script>

<template>
  <CampoBase v-bind="{ ...propiedadesCampo, etiqueta: '' }" v-slot="campo">
    <div class="control-booleano">
      <Checkbox v-bind="$attrs" :input-id="campo.id" :model-value="modelValue" binary :required="campo.required" :disabled="campo.disabled"
        :readonly="campo.readonly" :invalid="campo.invalid" :aria-invalid="campo.invalid ? 'true' : undefined" :aria-describedby="campo.describedBy" @update:model-value="actualizar"
        @focus="emitir('focus', $event)" @blur="emitir('blur', $event)" />
      <label v-if="propiedades.etiqueta" :for="campo.id">{{ propiedades.etiqueta }}<span v-if="propiedades.obligatorio" aria-hidden="true"> *</span></label>
      <slot name="etiqueta" :id="campo.id" />
    </div>
  </CampoBase>
</template>

<style scoped>
.control-booleano { display: inline-flex; min-height: var(--erp-altura-campo); align-items: center; gap: var(--erp-espacio-2); }
.control-booleano label { cursor: pointer; color: var(--erp-color-texto); }
@media (pointer: coarse) { .control-booleano { min-height: max(var(--erp-altura-campo), 44px); } }
</style>
