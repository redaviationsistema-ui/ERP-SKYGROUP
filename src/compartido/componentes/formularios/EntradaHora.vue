<script setup>
import { computed } from 'vue'
import CampoBase from './CampoBase.vue'
import { crearPropiedadesCampo, extraerPropiedadesCampo, validarHoraCivil, VALORES_VACIOS_CAMPO } from '@/compartido/contratos/formularios.contratos'

defineOptions({ inheritAttrs: false })
const propiedades = defineProps({ ...crearPropiedadesCampo(), modelValue: { type: String, default: VALORES_VACIOS_CAMPO.hora }, paso: { type: Number, default: 60 } })
const emitir = defineEmits(['update:modelValue', 'blur', 'focus'])
const propiedadesCampo = computed(() => extraerPropiedadesCampo(propiedades))
function actualizar(evento) {
  const valor = evento.target.value
  emitir('update:modelValue', valor === '' ? null : validarHoraCivil(valor) ? valor : null)
}
</script>

<template>
  <CampoBase v-bind="propiedadesCampo" v-slot="campo">
    <input v-bind="$attrs" :id="campo.id" type="time" :step="paso" :value="modelValue ?? ''" :required="campo.required"
      :disabled="campo.disabled" :readonly="campo.readonly" :aria-invalid="campo.invalid ? 'true' : undefined" :aria-describedby="campo.describedBy"
      :aria-labelledby="campo.etiquetaId" class="entrada-hora" @input="actualizar" @blur="emitir('blur', $event)" @focus="emitir('focus', $event)" />
  </CampoBase>
</template>

<style scoped>
.entrada-hora { width: 100%; min-width: 0; min-height: var(--erp-altura-campo); border: 1px solid var(--erp-color-borde); border-radius: var(--erp-radio-md); background: var(--erp-color-superficie); color: var(--erp-color-texto); padding: 0 var(--erp-espacio-3); font: inherit; }
.entrada-hora:focus-visible { outline: 2px solid var(--erp-color-borde-activo); outline-offset: 2px; }
.entrada-hora[aria-invalid='true'] { border-color: var(--erp-color-error); }
</style>
