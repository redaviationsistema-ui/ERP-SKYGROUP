<script setup>
import { computed } from 'vue'
import DatePicker from 'primevue/datepicker'
import CampoBase from './CampoBase.vue'
import { useFormatosRegionales } from '@/compartido/composables/useFormatosRegionales'
import { crearPropiedadesCampo, extraerPropiedadesCampo, validarFechaCalendario, VALORES_VACIOS_CAMPO } from '@/compartido/contratos/formularios.contratos'

defineOptions({ inheritAttrs: false })
const propiedades = defineProps({ ...crearPropiedadesCampo(), modelValue: { type: String, default: VALORES_VACIOS_CAMPO.fecha }, fechaMinima: { type: String, default: undefined }, fechaMaxima: { type: String, default: undefined }, permitirLimpiar: { type: Boolean, default: true } })
const emitir = defineEmits(['update:modelValue', 'blur', 'focus'])
const regionales = useFormatosRegionales()
const propiedadesCampo = computed(() => extraerPropiedadesCampo(propiedades))
const formatoFecha = computed(() => regionales.idioma.value === 'en-US' ? 'mm/dd/yy' : 'dd/mm/yy')
function fechaLocal(valor) {
  if (!validarFechaCalendario(valor)) return null
  const [anio, mes, dia] = valor.split('-').map(Number)
  const fecha = new Date(0)
  fecha.setHours(0, 0, 0, 0)
  fecha.setFullYear(anio, mes - 1, dia)
  return fecha
}
function valorCalendario(fecha) {
  if (!(fecha instanceof Date) || Number.isNaN(fecha.getTime())) return null
  const relleno = (numero) => String(numero).padStart(2, '0')
  return `${String(fecha.getFullYear()).padStart(4, '0')}-${relleno(fecha.getMonth() + 1)}-${relleno(fecha.getDate())}`
}
const modeloVisual = computed(() => fechaLocal(propiedades.modelValue))
const minimo = computed(() => fechaLocal(propiedades.fechaMinima))
const maximo = computed(() => fechaLocal(propiedades.fechaMaxima))
</script>

<template>
  <CampoBase v-bind="propiedadesCampo" v-slot="campo">
    <DatePicker v-bind="$attrs" :input-id="campo.id" :model-value="modeloVisual" update-model-type="date" :date-format="formatoFecha"
      :min-date="minimo" :max-date="maximo" :show-clear="permitirLimpiar" :required="campo.required" :disabled="campo.disabled"
      :readonly="campo.readonly" :invalid="campo.invalid" :aria-invalid="campo.invalid ? 'true' : undefined" :aria-describedby="campo.describedBy" :aria-labelledby="campo.etiquetaId"
      @update:model-value="emitir('update:modelValue', $event == null ? null : valorCalendario($event))"
      @blur="emitir('blur', $event)" @focus="emitir('focus', $event)" />
  </CampoBase>
</template>
