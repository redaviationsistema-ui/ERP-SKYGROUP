<script setup>
import { useI18n } from 'vue-i18n'
import GraficoBase from './GraficoBase.vue'

defineProps({ dato: { type: Object, required: true }, titulo: { type: String, required: true } })
const { t } = useI18n({ useScope: 'global' })
</script>

<template>
  <GraficoBase
    corporativo
    tipo="barras"
    :etiquetas="dato.datos.etiquetas"
    :series="dato.datos.series"
    :filas="dato.filas"
    :titulo="titulo"
    :etiqueta-accesible="`${titulo}. ${t('panel.graficos.descripcionFinanciera')}`"
  />
</template>
