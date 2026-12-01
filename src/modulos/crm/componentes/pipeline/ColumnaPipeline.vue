<script setup>
import { useI18n } from 'vue-i18n'
import TarjetaOportunidad from './TarjetaOportunidad.vue'

defineProps({
  nombreLinea: { type: Function, default: (id) => id },
  etapa: { type: Object, required: true }, cargando: Boolean, error: { type: Object, default: null },
  sinRegistrosGlobales: Boolean, parcial: Boolean, idioma: { type: String, default: 'es-MX' },
  puedeCambiar: Boolean, operacionesEnCurso: { type: Object, default: () => new Map() },
  operacionesInciertas: { type: Object, default: () => new Set() }, transicionesDesde: { type: Function, required: true },
})
const emitir = defineEmits(['cambiarEtapa'])
const { t } = useI18n({ useScope: 'global' })
</script>

<template>
  <section class="columna-pipeline" :style="{ '--color-etapa': etapa.color }" :aria-labelledby="`titulo-etapa-${etapa.id}`">
    <header class="columna-pipeline__encabezado">
      <h2 :id="`titulo-etapa-${etapa.id}`">{{ t(etapa.claveNombre) }}</h2>
      <span v-if="etapa.conteoConfirmado" class="columna-pipeline__conteo">0</span>
      <span v-else class="columna-pipeline__conteo" :aria-label="t('crm.pipeline.registrosVisibles', { cantidad: etapa.registros.length })">{{ etapa.registros.length }} {{ t('crm.pipeline.visibles') }}</span>
    </header>
    <p v-if="cargando" class="columna-pipeline__mensaje" role="status">{{ t('estados.cargando') }}</p>
    <p v-else-if="error" class="columna-pipeline__mensaje" role="alert">{{ t('crm.pipeline.errorConsulta') }}</p>
    <p v-else-if="sinRegistrosGlobales" class="columna-pipeline__mensaje">{{ t('crm.pipeline.etapaVacia') }}</p>
    <p v-else-if="etapa.registros.length === 0" class="columna-pipeline__mensaje">{{ t(parcial ? 'crm.pipeline.sinRegistrosVisibles' : 'crm.pipeline.etapaVacia') }}</p>
    <div class="columna-pipeline__tarjetas" :data-pipeline-etapa="etapa.id" :aria-label="t('crm.pipeline.tarjetasDeEtapa', { etapa: t(etapa.claveNombre) })">
      <TarjetaOportunidad v-for="oportunidad in etapa.registros" :key="oportunidad.id" :data-id="oportunidad.id" :oportunidad="oportunidad" :linea="nombreLinea(oportunidad.lineaNegocioId)" :etapa="etapa" :idioma="idioma" :puede-cambiar="puedeCambiar" :procesando="operacionesEnCurso.has(String(oportunidad.id))" :incierta="operacionesInciertas.has(String(oportunidad.id))" :etapas-permitidas="transicionesDesde(etapa.id)" @cambiar-etapa="(...argumentos) => emitir('cambiarEtapa', ...argumentos)" />
    </div>
  </section>
</template>

<style scoped>
.columna-pipeline { display: flex; flex: 0 0 min(20rem, 86vw); flex-direction: column; min-width: 0; min-height: 12rem; border: 1px solid var(--erp-color-borde); border-top: 3px solid var(--color-etapa); border-radius: var(--erp-radio-md); background: var(--erp-color-superficie-secundaria); }
.columna-pipeline__encabezado { display: flex; align-items: center; justify-content: space-between; gap: var(--erp-espacio-2); padding: var(--erp-espacio-3); }
.columna-pipeline__encabezado h2 { margin: 0; font-size: var(--erp-texto-base); }
.columna-pipeline__conteo { color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-xs); white-space: nowrap; }
.columna-pipeline__mensaje { margin: 0; padding: var(--erp-espacio-3); color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-sm); }
.columna-pipeline__tarjetas { display: grid; align-content: start; gap: var(--erp-espacio-2); flex: 1; min-height: 8rem; padding: var(--erp-espacio-2); }
</style>
