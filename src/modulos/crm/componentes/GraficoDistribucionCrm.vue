<script setup>
import { computed, defineAsyncComponent } from 'vue'

const propiedades = defineProps({ titulo: { type: String, required: true }, elementos: { type: Array, default: () => [] } })
const GraficoBase = defineAsyncComponent(() => import('@/modulos/panel/componentes/graficos/GraficoBase.vue'))
const etiquetas = computed(() => propiedades.elementos.map(({ nombre }) => nombre))
const valores = computed(() => propiedades.elementos.map(({ cantidad }) => cantidad))
const filas = computed(() => propiedades.elementos.map(({ nombre, cantidad }) => ({ serie: propiedades.titulo, etiqueta: nombre, valor: cantidad, tipoDato: 'cantidad', unidad: 'registros' })))
const series = computed(() => [{ etiqueta: propiedades.titulo, tipoDato: 'cantidad', unidad: 'registros', valores: valores.value, valoresOriginales: valores.value }])
</script>

<template>
  <section class="grafico-distribucion-crm" :aria-label="titulo">
    <h2>{{ titulo }}</h2>
    <GraficoBase compacto v-if="elementos.length" tipo="dona" :titulo="titulo" :etiqueta-accesible="titulo" :etiquetas="etiquetas" :series="series" :filas="filas" />
    <p v-else>{{ $t('crm.dashboard.sinDistribucion') }}</p>
  </section>
</template>

<style scoped>
.grafico-distribucion-crm { display: grid; align-content: start; gap: var(--erp-espacio-2); min-width: 0; padding: var(--erp-espacio-3); border: var(--erp-borde-grosor) solid var(--erp-color-borde); border-radius: var(--erp-radio-tarjeta); background: var(--erp-color-superficie); }
.grafico-distribucion-crm :deep(.grafico-base__lienzo) { height: 12rem; }
.grafico-distribucion-crm p { margin: 0; color: var(--erp-color-texto-secundario); }
.grafico-distribucion-crm h2 { margin: 0; font-size: var(--erp-texto-md); }
</style>
