<script setup>
import { computed } from 'vue'
import Password from 'primevue/password'
import CampoBase from './CampoBase.vue'
import { crearPropiedadesCampo, extraerPropiedadesCampo } from '@/compartido/contratos/formularios.contratos'

defineOptions({ inheritAttrs: false })
const propiedades = defineProps({ ...crearPropiedadesCampo(), modelValue: { type: String, default: '' }, mostrarContrasena: { type: Boolean, default: true }, indicadorFortaleza: { type: Boolean, default: false }, autocomplete: { type: String, default: 'current-password' }, placeholder: { type: String, default: '' } })
const emitir = defineEmits(['update:modelValue', 'blur', 'focus'])
const propiedadesCampo = computed(() => extraerPropiedadesCampo(propiedades))
</script>

<template>
  <CampoBase v-bind="propiedadesCampo" v-slot="campo">
    <Password v-bind="$attrs" :input-id="campo.id" :model-value="modelValue" :feedback="indicadorFortaleza" :toggle-mask="mostrarContrasena"
      :autocomplete="autocomplete" :placeholder="placeholder" :required="campo.required" :disabled="campo.disabled" :readonly="campo.readonly"
      :invalid="campo.invalid" :aria-invalid="campo.invalid ? 'true' : undefined" :aria-describedby="campo.describedBy" :aria-labelledby="campo.etiquetaId" :input-props="{ autocomplete }"
      @update:model-value="emitir('update:modelValue', $event ?? '')" @blur="emitir('blur', $event)" @focus="emitir('focus', $event)" />
  </CampoBase>
</template>
