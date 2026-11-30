<script setup>
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { convertirInstanteLocal, presentarInstanteLocal } from '../utilidades/instantesCrm'

const propiedades = defineProps({
  id: { type: String, required: true },
  modelValue: { type: String, default: null },
  zonaHoraria: { type: String, default: null },
  deshabilitado: Boolean,
})
const emitir = defineEmits(['update:modelValue', 'blur'])
const { t } = useI18n({ useScope: 'global' })
const valorLocal = ref(presentarInstanteLocal(propiedades.modelValue, propiedades.zonaHoraria))
const error = ref(false)
const zonaDisponible = computed(() => Boolean(propiedades.zonaHoraria))
watch(() => [propiedades.modelValue, propiedades.zonaHoraria], () => {
  valorLocal.value = presentarInstanteLocal(propiedades.modelValue, propiedades.zonaHoraria)
  error.value = false
})

function actualizar(evento) {
  valorLocal.value = evento.target.value
  error.value = false
  if (!valorLocal.value) {
    emitir('update:modelValue', null)
    return
  }
  try { emitir('update:modelValue', convertirInstanteLocal(valorLocal.value, propiedades.zonaHoraria)) } catch { error.value = true }
}
</script>

<template>
  <input :id="id" v-model="valorLocal" type="datetime-local" :disabled="deshabilitado || !zonaDisponible" :aria-invalid="error ? 'true' : undefined" :aria-describedby="error ? `${id}-error` : undefined" @input="actualizar" @blur="emitir('blur')">
  <small v-if="!zonaDisponible" role="status">{{ t('crm.llamadas.zonaHorariaNoDisponible') }}</small>
  <small v-else-if="error" :id="`${id}-error`" role="alert">{{ t('crm.llamadas.horaLocalInvalida') }}</small>
</template>
