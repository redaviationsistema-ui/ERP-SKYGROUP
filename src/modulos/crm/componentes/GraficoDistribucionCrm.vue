<script setup>
import { computed, defineAsyncComponent } from 'vue'

const propiedades = defineProps({ titulo: { type: String, required: true }, elementos: { type: Array, default: () => [] } })
const GraficoBase = defineAsyncComponent(() => import('@/modulos/panel/componentes/graficos/GraficoBase.vue'))
const etiquetas = computed(() => propiedades.elementos.map(({ nombre }) => nombre))
const valores = computed(() => propiedades.elementos.map(({ cantidad }) => cantidad))
const filas = computed(() => propiedades.elementos.map(({ nombre, cantidad }) => ({ etiqueta: nombre, valor: cantidad, tipoDato: 'cantidad', unidad: 'registros' })))
const series = computed(() => [{ etiqueta: propiedades.titulo, tipoDato: 'cantidad', unidad: 'registros', valores: valores.value, valoresOriginales: valores.value }])
</script>

<template>
  <section class="grafico-distribucion-crm">
    <GraficoBase v-if="elementos.length" tipo="dona" :titulo="titulo" :etiqueta-accesible="titulo" :etiquetas="etiquetas" :series="series" :filas="filas" />
  </section>
</template>

<style scoped>
.grafico-distribucion-crm { min-width: 0; padding: var(--erp-padding-contenedor); border: var(--erp-borde-grosor) solid var(--erp-color-borde); border-radius: var(--erp-radio-tarjeta); background: var(--erp-color-superficie); }
</style>
