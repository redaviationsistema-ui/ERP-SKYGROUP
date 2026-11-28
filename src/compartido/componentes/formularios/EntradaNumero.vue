<script setup>
import { computed } from 'vue'
import InputNumber from 'primevue/inputnumber'
import CampoBase from './CampoBase.vue'
import { useFormatosRegionales } from '@/compartido/composables/useFormatosRegionales'
import { crearPropiedadesCampo, extraerPropiedadesCampo, VALORES_VACIOS_CAMPO } from '@/compartido/contratos/formularios.contratos'

defineOptions({ inheritAttrs: false })
const propiedades = defineProps({
  ...crearPropiedadesCampo(), modelValue: { type: Number, default: VALORES_VACIOS_CAMPO.numero }, minimo: { type: Number, default: undefined },
  maximo: { type: Number, default: undefined }, paso: { type: Number, default: 1 }, decimalesMinimos: { type: Number, default: undefined },
  decimalesMaximos: { type: Number, default: undefined }, agrupacion: { type: Boolean, default: true }, prefijo: { type: String, default: '' }, sufijo: { type: String, default: '' },
})
const emitir = defineEmits(['update:modelValue', 'blur', 'focus'])
const regionales = useFormatosRegionales()
const propiedadesCampo = computed(() => extraerPropiedadesCampo(propiedades))
function emitirValor(valor) { emitir('update:modelValue', typeof valor === 'number' && Number.isFinite(valor) ? valor : null) }
</script>

<template>
  <CampoBase v-bind="propiedadesCampo" v-slot="campo">
    <InputNumber
      v-bind="$attrs" :input-id="campo.id" :model-value="modelValue" :locale="regionales.idioma.value"
      :min="minimo" :max="maximo" :step="paso" :min-fraction-digits="decimalesMinimos" :max-fraction-digits="decimalesMaximos"
      :use-grouping="agrupacion" :prefix="prefijo" :suffix="sufijo" :allow-empty="true" :required="campo.required"
      :disabled="campo.disabled" :readonly="campo.readonly" :invalid="campo.invalid" :aria-invalid="campo.invalid ? 'true' : undefined" :aria-describedby="campo.describedBy"
      :aria-labelledby="campo.etiquetaId" @update:model-value="emitirValor" @blur="emitir('blur', $event)" @focus="emitir('focus', $event)"
    />
  </CampoBase>
</template>
