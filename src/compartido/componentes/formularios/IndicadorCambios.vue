<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const propiedades = defineProps({ modificado: Boolean, guardando: Boolean, guardadoConfirmado: Boolean })
const { t } = useI18n()
const clave = computed(() => {
  if (propiedades.guardando) return 'formulario.guardando'
  if (propiedades.modificado) return 'mensajes.cambiosSinGuardar'
  if (propiedades.guardadoConfirmado) return 'mensajes.guardadoCorrectamente'
  return 'formulario.sinCambios'
})
</script>

<template>
  <p class="indicador-cambios" role="status">{{ t(clave) }}</p>
</template>

<style scoped>
.indicador-cambios { margin: 0; color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-sm); }
</style>
