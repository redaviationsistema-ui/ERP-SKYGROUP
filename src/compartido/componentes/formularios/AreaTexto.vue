<script setup>
import { computed } from 'vue'
import Textarea from 'primevue/textarea'
import CampoBase from './CampoBase.vue'
import { crearPropiedadesCampo, extraerPropiedadesCampo } from '@/compartido/contratos/formularios.contratos'

defineOptions({ inheritAttrs: false })
const propiedades = defineProps({ ...crearPropiedadesCampo(), modelValue: { type: String, default: '' }, placeholder: { type: String, default: '' }, filas: { type: Number, default: 3 }, longitudMaxima: { type: Number, default: undefined }, autoRedimensionar: { type: Boolean, default: false }, contador: { type: Boolean, default: false } })
const emitir = defineEmits(['update:modelValue', 'blur', 'focus'])
const propiedadesCampo = computed(() => extraerPropiedadesCampo(propiedades))
</script>

<template>
  <CampoBase v-bind="propiedadesCampo" v-slot="campo">
    <div class="area-texto">
      <Textarea v-bind="$attrs" :id="campo.id" :model-value="modelValue" :placeholder="placeholder" :rows="filas" :maxlength="longitudMaxima"
        :auto-resize="autoRedimensionar" :required="campo.required" :disabled="campo.disabled" :readonly="campo.readonly" :invalid="campo.invalid"
        :aria-invalid="campo.invalid ? 'true' : undefined" :aria-describedby="campo.describedBy" :aria-labelledby="campo.etiquetaId" @update:model-value="emitir('update:modelValue', $event ?? '')"
        @blur="emitir('blur', $event)" @focus="emitir('focus', $event)" />
      <span v-if="contador" class="area-texto__contador" aria-live="polite">{{ modelValue?.length ?? 0 }}<template v-if="longitudMaxima"> / {{ longitudMaxima }}</template></span>
    </div>
  </CampoBase>
</template>

<style scoped>
.area-texto { display: grid; width: 100%; min-width: 0; gap: var(--erp-espacio-1); }
.area-texto :deep(.p-textarea) { width: 100%; min-width: 0; resize: vertical; overflow-wrap: anywhere; }
.area-texto__contador { justify-self: end; color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-xs); }
</style>
