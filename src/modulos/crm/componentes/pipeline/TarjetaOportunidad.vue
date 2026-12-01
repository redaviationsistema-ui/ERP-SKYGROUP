<script setup>
import { useI18n } from 'vue-i18n'
import { presentarPresupuesto } from '../../utilidades/presentarPresupuesto'

const propiedades = defineProps({
  linea: { type: String, default: null },
  oportunidad: { type: Object, required: true },
  etapa: { type: Object, required: true },
  etapasPermitidas: { type: Array, default: () => [] },
  idioma: { type: String, default: 'es-MX' },
  puedeCambiar: Boolean,
  procesando: Boolean,
  incierta: Boolean,
})
const emitir = defineEmits(['cambiarEtapa'])
const { t } = useI18n({ useScope: 'global' })
function referencia(valor) { return valor && typeof valor === 'object' ? valor.nombre ?? String(valor.id) : valor ?? '—' }
function cambiar(evento) {
  const destino = evento.target.value
  if (destino && destino !== String(propiedades.etapa.id)) emitir('cambiarEtapa', propiedades.oportunidad.id, propiedades.etapa.id, destino)
}
</script>

<template>
  <article class="tarjeta-oportunidad" :data-oportunidad-id="oportunidad.id" :aria-busy="procesando || undefined">
    <div class="tarjeta-oportunidad__encabezado">
      <span v-if="puedeCambiar" class="tarjeta-oportunidad__asa" aria-hidden="true" :title="t('crm.pipeline.arrastrar')">⠿</span>
      <RouterLink :to="{ name: 'crm-oportunidad-detalle', params: { id: oportunidad.id } }">{{ oportunidad.titulo }}</RouterLink>
    </div>
    <dl class="tarjeta-oportunidad__datos">
      <dt>{{ t('crm.clasificacion.linea') }}</dt><dd>{{ linea ?? t('crm.clasificacion.sinLinea') }}</dd>
      <template v-if="oportunidad.empresa"><dt>{{ t('crm.oportunidades.campos.empresa') }}</dt><dd>{{ referencia(oportunidad.empresa) }}</dd></template>
      <template v-if="oportunidad.cliente"><dt>{{ t('crm.oportunidades.campos.cliente') }}</dt><dd>{{ referencia(oportunidad.cliente) }}</dd></template>
      <template v-if="oportunidad.prospecto"><dt>{{ t('crm.oportunidades.campos.prospecto') }}</dt><dd>{{ referencia(oportunidad.prospecto) }}</dd></template>
      <template v-if="oportunidad.categoriaComercial"><dt>{{ t('crm.oportunidades.campos.categoria') }}</dt><dd>{{ referencia(oportunidad.categoriaComercial) }}</dd></template>
      <template v-if="oportunidad.importeEstimado"><dt>{{ t('crm.oportunidades.campos.importe') }}</dt><dd>{{ presentarPresupuesto(oportunidad.importeEstimado, idioma) }}</dd></template>
      <template v-if="oportunidad.probabilidad != null"><dt>{{ t('crm.oportunidades.campos.probabilidad') }}</dt><dd>{{ oportunidad.probabilidad }} %</dd></template>
      <template v-if="oportunidad.ejecutivoResponsable"><dt>{{ t('crm.oportunidades.campos.ejecutivo') }}</dt><dd>{{ referencia(oportunidad.ejecutivoResponsable) }}</dd></template>
      <template v-if="oportunidad.fechaEstimadaCierre"><dt>{{ t('crm.oportunidades.campos.cierre') }}</dt><dd>{{ oportunidad.fechaEstimadaCierre }}</dd></template>
      <template v-if="oportunidad.fechaProximoSeguimiento"><dt>{{ t('crm.oportunidades.campos.seguimiento') }}</dt><dd>{{ oportunidad.fechaProximoSeguimiento }}</dd></template>
      <template v-if="oportunidad.estado"><dt>{{ t('crm.oportunidades.campos.estado') }}</dt><dd>{{ referencia(oportunidad.estado) }}</dd></template>
    </dl>
    <label v-if="puedeCambiar" class="tarjeta-oportunidad__cambio">
      <span>{{ t('crm.pipeline.cambiarEtapa') }}</span>
      <select :value="etapa.id" :disabled="procesando || etapasPermitidas.length === 0" :aria-label="t('crm.pipeline.cambiarEtapaOportunidad', { titulo: oportunidad.titulo })" @change="cambiar">
        <option :value="etapa.id">{{ t(etapa.claveNombre) }}</option>
        <option v-for="destino in etapasPermitidas" :key="destino.id" :value="destino.id">{{ t(destino.claveNombre) }}</option>
      </select>
    </label>
    <p v-if="procesando" class="tarjeta-oportunidad__estado" role="status">{{ t('crm.pipeline.cambioProcesando') }}</p>
    <p v-if="incierta" class="tarjeta-oportunidad__estado" role="alert">{{ t('crm.pipeline.cambioNoConfirmado') }}</p>
  </article>
</template>

<style scoped>
.tarjeta-oportunidad { display: grid; gap: var(--erp-espacio-2); min-width: 0; padding: var(--erp-espacio-3); border: 1px solid var(--erp-color-borde); border-radius: var(--erp-radio-md); background: var(--erp-color-superficie); box-shadow: var(--erp-sombra-sm); }
.tarjeta-oportunidad__encabezado { display: flex; gap: var(--erp-espacio-2); align-items: start; }
.tarjeta-oportunidad__encabezado a { color: var(--erp-color-texto); font-weight: 650; overflow-wrap: anywhere; }
.tarjeta-oportunidad__asa { color: var(--erp-color-texto-secundario); cursor: grab; user-select: none; }
.tarjeta-oportunidad__datos { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: var(--erp-espacio-1) var(--erp-espacio-2); margin: 0; font-size: var(--erp-texto-xs); }
.tarjeta-oportunidad__datos dt { color: var(--erp-color-texto-secundario); }
.tarjeta-oportunidad__datos dd { margin: 0; overflow-wrap: anywhere; text-align: end; }
.tarjeta-oportunidad__cambio { display: grid; gap: var(--erp-espacio-1); font-size: var(--erp-texto-sm); }
.tarjeta-oportunidad__cambio select { min-height: var(--erp-altura-campo); color: var(--erp-color-texto); background: var(--erp-color-superficie); border: 1px solid var(--erp-color-borde-control); border-radius: var(--erp-radio-md); padding-inline: var(--erp-espacio-2); }
.tarjeta-oportunidad__estado { margin: 0; font-size: var(--erp-texto-xs); }
</style>
