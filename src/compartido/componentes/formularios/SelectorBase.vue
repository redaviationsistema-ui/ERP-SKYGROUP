<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import Select from 'primevue/select'
import CampoBase from './CampoBase.vue'
import { crearPropiedadesCampo, extraerPropiedadesCampo, FORMATOS_SELECCION, obtenerValorCampo, VALORES_VACIOS_CAMPO } from '@/compartido/contratos/formularios.contratos'

defineOptions({ inheritAttrs: false })
const propiedades = defineProps({ ...crearPropiedadesCampo(), modelValue: { type: [String, Number], default: VALORES_VACIOS_CAMPO.seleccion }, opciones: { type: Array, default: () => [] }, campoEtiqueta: { type: String, default: 'etiqueta' }, campoValor: { type: String, default: 'valor' }, campoDeshabilitado: { type: String, default: 'deshabilitado' }, filtrable: { type: Boolean, default: false }, permitirLimpiar: { type: Boolean, default: false }, cargando: { type: Boolean, default: false }, placeholder: { type: String, default: '' }, formato: { type: String, default: 'individual', validator: (valor) => FORMATOS_SELECCION.includes(valor) } })
const emitir = defineEmits(['update:modelValue', 'blur', 'focus'])
const { t } = useI18n({ useScope: 'global' })
const propiedadesCampo = computed(() => extraerPropiedadesCampo(propiedades))
</script>

<template>
  <CampoBase v-bind="propiedadesCampo" v-slot="campo">
    <Select v-bind="$attrs" :input-id="campo.id" :model-value="modelValue" :options="opciones" :option-label="campoEtiqueta" :option-value="campoValor"
      :option-disabled="campoDeshabilitado" :filter="filtrable" :show-clear="permitirLimpiar" :loading="cargando" :placeholder="placeholder"
      :empty-message="t('mensajes.sinResultados')" :empty-filter-message="t('mensajes.sinResultados')" :required="campo.required" :disabled="campo.disabled"
      :readonly="campo.readonly" :invalid="campo.invalid" :aria-invalid="campo.invalid ? 'true' : undefined" :aria-describedby="campo.describedBy" :aria-labelledby="campo.etiquetaId"
      :data-formato="formato" @update:model-value="emitir('update:modelValue', $event)" @blur="emitir('blur', $event)" @focus="emitir('focus', $event)">
      <template #option="ranura"><slot name="opcion" v-bind="ranura">{{ obtenerValorCampo(ranura.option, campoEtiqueta) }}</slot></template>
    </Select>
  </CampoBase>
</template>
