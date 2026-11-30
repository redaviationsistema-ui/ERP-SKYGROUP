<script setup>
import { computed, defineAsyncComponent } from 'vue'
import { useI18n } from 'vue-i18n'

const propiedades = defineProps({ etapas: { type: Array, default: () => [] } })
const { t } = useI18n({ useScope: 'global' })
const GraficoBase = defineAsyncComponent(() => import('@/modulos/panel/componentes/graficos/GraficoBase.vue'))
const etapasConDatos = computed(() => propiedades.etapas.filter(({ cantidad }) => Number.isInteger(cantidad) && cantidad >= 0))
const etiquetas = computed(() => etapasConDatos.value.map(({ nombre, claveNombre }) => claveNombre ? t(claveNombre) : nombre))
const filas = computed(() => etapasConDatos.value.map(({ nombre, cantidad }) => ({ etiqueta: nombre, valor: cantidad, tipoDato: 'cantidad', unidad: 'registros' })))
const series = computed(() => [{ etiqueta: t('crm.dashboard.distribucionActual'), tipoDato: 'cantidad', unidad: 'registros', valores: etapasConDatos.value.map(({ cantidad }) => cantidad), valoresOriginales: etapasConDatos.value.map(({ cantidad }) => cantidad) }])
</script>

<template>
  <section class="grafico-etapas-crm" aria-labelledby="crm-etapas-titulo">
    <h2 id="crm-etapas-titulo">{{ t('crm.dashboard.etapas') }}</h2>
    <p>{{ t('crm.dashboard.etapasNota') }}</p>
    <GraficoBase v-if="etapasConDatos.length" tipo="barras" :titulo="t('crm.dashboard.etapas')" :etiqueta-accesible="t('crm.dashboard.etapas')" :etiquetas="etiquetas" :series="series" :filas="filas" />
    <p v-else role="status">{{ t('crm.dashboard.sinDistribucion') }}</p>
  </section>
</template>

<style scoped>
.grafico-etapas-crm { display: grid; gap: var(--erp-espacio-2); min-width: 0; padding: var(--erp-padding-contenedor); border: var(--erp-borde-grosor) solid var(--erp-color-borde); border-radius: var(--erp-radio-tarjeta); background: var(--erp-color-superficie); }
.grafico-etapas-crm h2, .grafico-etapas-crm p { margin: 0; }
.grafico-etapas-crm > p { color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-sm); }
</style>
