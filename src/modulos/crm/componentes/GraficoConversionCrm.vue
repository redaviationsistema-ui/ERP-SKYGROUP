<script setup>
import { computed, defineAsyncComponent } from 'vue'
import { useI18n } from 'vue-i18n'

const propiedades = defineProps({ ganadas: { type: Number, required: true }, perdidas: { type: Number, required: true } })
const { t } = useI18n({ useScope: 'global' })
const GraficoBase = defineAsyncComponent(() => import('@/modulos/panel/componentes/graficos/GraficoBase.vue'))
const etiquetas = computed(() => [t('crm.reportes.conversionGrafico.ganadas'), t('crm.reportes.conversionGrafico.perdidas')])
const valores = computed(() => [propiedades.ganadas, propiedades.perdidas])
const filas = computed(() => etiquetas.value.map((etiqueta, indice) => ({ etiqueta, valor: valores.value[indice], tipoDato: 'cantidad', unidad: 'registros' })))
const series = computed(() => [{ etiqueta: t('crm.reportes.conversionGrafico.serie'), tipoDato: 'cantidad', unidad: 'registros', valores: valores.value, valoresOriginales: valores.value }])
</script>

<template>
  <section class="grafico-conversion-crm" :aria-label="t('crm.reportes.conversionGrafico.titulo')">
    <h2>{{ t('crm.reportes.conversionGrafico.titulo') }}</h2>
    <GraficoBase compacto tipo="dona" :titulo="t('crm.reportes.conversionGrafico.titulo')" :etiqueta-accesible="t('crm.reportes.conversionGrafico.titulo')" :etiquetas="etiquetas" :series="series" :filas="filas" />
  </section>
</template>

<style scoped>
.grafico-conversion-crm { display: grid; gap: var(--erp-espacio-2); min-width: 0; padding: var(--erp-padding-contenedor); border: var(--erp-borde-grosor) solid var(--erp-color-borde); border-radius: var(--erp-radio-tarjeta); background: var(--erp-color-superficie); }
.grafico-conversion-crm h2 { margin: 0; font-size: var(--erp-texto-md); }
</style>
