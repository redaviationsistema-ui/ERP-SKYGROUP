<script setup>
import { useI18n } from 'vue-i18n'
import GrupoCampos from './GrupoCampos.vue'

defineProps({
  claveTitulo: String,
  claveDescripcion: String,
  icono: String,
  columnas: { type: Number, default: 1 },
})
const { t } = useI18n()
</script>

<template>
  <GrupoCampos
    :titulo="claveTitulo ? t(claveTitulo) : ''"
    :descripcion="claveDescripcion ? t(claveDescripcion) : ''"
    :icono="icono"
    :columnas="columnas"
    responsivo
  >
    <template v-if="$slots.acciones" #acciones><slot name="acciones" /></template>
    <slot />
    <template v-if="$slots.pie" #pie><slot name="pie" /></template>
  </GrupoCampos>
</template>
