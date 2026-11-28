<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import MultiSelect from 'primevue/multiselect'
import CampoBase from './CampoBase.vue'
import { crearPropiedadesCampo, extraerPropiedadesCampo, obtenerValorCampo } from '@/compartido/contratos/formularios.contratos'

defineOptions({ inheritAttrs: false })
const propiedades = defineProps({ ...crearPropiedadesCampo(), modelValue: { type: Array, default: () => [] }, opciones: { type: Array, default: () => [] }, campoEtiqueta: { type: String, default: 'etiqueta' }, campoValor: { type: String, default: 'valor' }, campoDeshabilitado: { type: String, default: 'deshabilitado' }, filtrable: { type: Boolean, default: false }, limiteSeleccion: { type: Number, default: undefined }, cargando: { type: Boolean, default: false }, placeholder: { type: String, default: '' } })
const emitir = defineEmits(['update:modelValue', 'blur', 'focus'])
const { t } = useI18n({ useScope: 'global' })
const propiedadesCampo = computed(() => extraerPropiedadesCampo(propiedades))
function actualizar(valores) { emitir('update:modelValue', Array.isArray(valores) ? [...valores] : []) }
</script>

<template>
  <CampoBase v-bind="propiedadesCampo" v-slot="campo">
    <MultiSelect v-bind="$attrs" :input-id="campo.id" :model-value="modelValue" :options="opciones" :option-label="campoEtiqueta" :option-value="campoValor"
      :option-disabled="campoDeshabilitado" :filter="filtrable" :selection-limit="limiteSeleccion" :loading="cargando" :placeholder="placeholder"
      :empty-message="t('mensajes.sinResultados')" :empty-filter-message="t('mensajes.sinResultados')" :required="campo.required" :disabled="campo.disabled"
      :readonly="campo.readonly" :invalid="campo.invalid" :aria-invalid="campo.invalid ? 'true' : undefined" :aria-describedby="campo.describedBy" :aria-labelledby="campo.etiquetaId"
      @update:model-value="actualizar" @blur="emitir('blur', $event)" @focus="emitir('focus', $event)">
      <template #option="ranura"><slot name="opcion" v-bind="ranura">{{ obtenerValorCampo(ranura.option, campoEtiqueta) }}</slot></template>
    </MultiSelect>
  </CampoBase>
</template>
