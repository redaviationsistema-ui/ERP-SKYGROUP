<script setup>
import { computed, defineAsyncComponent } from 'vue'
import { etiquetarDatosGraficoCrm } from '../utilidades/etiquetasGraficosCrm'
import { useI18n } from 'vue-i18n'

const propiedades = defineProps({ compacto: Boolean, etapas: { type: Array, default: () => [] } })
const { t, te } = useI18n({ useScope: 'global' })
const GraficoBase = defineAsyncComponent(() => import('@/modulos/panel/componentes/graficos/GraficoBase.vue'))
const etapasConDatos = computed(() => etiquetarDatosGraficoCrm('etapas',
  propiedades.etapas.filter(({ cantidad }) => Number.isInteger(cantidad) && cantidad >= 0), { t, te }))
const etiquetas = computed(() => etapasConDatos.value.map(({ nombre }) => nombre))
const filas = computed(() => etapasConDatos.value.map(({ nombre, cantidad }) => ({
  serie: t('crm.dashboard.distribucionActual'), etiqueta: nombre, valor: cantidad, tipoDato: 'cantidad', unidad: 'registros',
})))
const series = computed(() => [{ etiqueta: t('crm.dashboard.distribucionActual'), tipoDato: 'cantidad', unidad: 'registros', valores: etapasConDatos.value.map(({ cantidad }) => cantidad), valoresOriginales: etapasConDatos.value.map(({ cantidad }) => cantidad) }])
</script>

<template>
  <section class="grafico-etapas-crm" :class="{ 'grafico-etapas-crm--compacto': compacto }" aria-labelledby="crm-etapas-titulo">
    <h2 id="crm-etapas-titulo">{{ t('crm.dashboard.etapas') }}</h2>
    <p>{{ t('crm.dashboard.etapasNota') }}</p>
    <GraficoBase compacto v-if="etapasConDatos.length" tipo="barras" :titulo="t('crm.dashboard.etapas')" :etiqueta-accesible="t('crm.dashboard.etapas')" :etiquetas="etiquetas" :series="series" :filas="filas" />
    <p v-else role="status">{{ t('crm.dashboard.sinDistribucion') }}</p>
  </section>
</template>

<style scoped>
.grafico-etapas-crm { display: grid; gap: var(--erp-espacio-2); min-width: 0; padding: var(--erp-padding-contenedor); border: var(--erp-borde-grosor) solid var(--erp-color-borde); border-radius: var(--erp-radio-tarjeta); background: var(--erp-color-superficie); }
.grafico-etapas-crm--compacto { padding: var(--erp-espacio-3); align-content: start; }
.grafico-etapas-crm--compacto h2 { font-size: var(--erp-texto-md); }
.grafico-etapas-crm--compacto :deep(.grafico-base__lienzo) { height: 10.5rem; }
.grafico-etapas-crm h2, .grafico-etapas-crm p { margin: 0; }
.grafico-etapas-crm > p { color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-sm); }
</style>
