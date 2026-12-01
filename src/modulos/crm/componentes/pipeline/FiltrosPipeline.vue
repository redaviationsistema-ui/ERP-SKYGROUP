<script setup>
import { configurarFiltroLinea } from '../../configuraciones/clasificacion-comercial.configuracion'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import FiltrosBase from '@/compartido/componentes/filtros/FiltrosBase.vue'

const propiedades = defineProps({ consulta: { type: Object, required: true }, lineas: { type: Array, default: () => [] }, etapas: { type: Array, default: () => [] }, deshabilitado: Boolean })
const { t } = useI18n({ useScope: 'global' })
const abierto = ref(false)
const busqueda = computed(() => propiedades.consulta.busqueda.termino.value)
const configuraciones = computed(() => ({
  lineaNegocioId: configurarFiltroLinea(propiedades.lineas),
  empresa: { claveTitulo: 'crm.oportunidades.campos.empresa' },
  cliente: { claveTitulo: 'crm.oportunidades.campos.cliente' },
  prospecto: { claveTitulo: 'crm.oportunidades.campos.prospecto' },
  categoriaComercial: { claveTitulo: 'crm.oportunidades.campos.categoria' },
  estado: { claveTitulo: 'crm.oportunidades.campos.estado' },
  etapaComercial: { claveTitulo: 'crm.oportunidades.campos.etapa', opciones: propiedades.etapas.map(({ id, claveNombre }) => ({ valor: id, claveTitulo: claveNombre })) },
  moneda: { claveTitulo: 'crm.oportunidades.campos.moneda' },
  ejecutivoResponsable: { claveTitulo: 'crm.oportunidades.campos.ejecutivo' },
  fechaEstimadaCierre: { claveTitulo: 'crm.oportunidades.campos.cierre' },
}))
function cambiarBusqueda(evento) { propiedades.consulta.busqueda.establecerTermino(evento.target.value) }
watch(() => propiedades.consulta.busqueda.terminoAplicado.value, () => { void propiedades.consulta.cargar().catch(() => {}) })
</script>

<template>
  <section class="filtros-pipeline" :aria-label="t('crm.pipeline.filtros.titulo')">
    <label class="filtros-pipeline__busqueda">{{ t('crm.oportunidades.buscar') }}<input type="search" :value="busqueda" :disabled="deshabilitado" @input="cambiarBusqueda"></label>
    <BotonBase :etiqueta="t('filtros.titulo')" icono="filtrar" variante="secundario" apariencia="contorno" :aria-expanded="abierto" @click="abierto = !abierto" />
    <FiltrosBase v-model:abierto="abierto" :modelo="consulta.filtros" :configuraciones="configuraciones" :deshabilitado="deshabilitado" @aplicar="consulta.cargar().catch(() => {})" />
  </section>
</template>

<style scoped>
.filtros-pipeline { display: flex; flex-wrap: wrap; align-items: end; gap: var(--erp-espacio-2); }
.filtros-pipeline__busqueda { display: grid; gap: var(--erp-espacio-1); width: min(100%, 28rem); }
.filtros-pipeline__busqueda input { min-height: var(--erp-altura-campo); padding-inline: var(--erp-espacio-3); border: 1px solid var(--erp-color-borde-control); border-radius: var(--erp-radio-md); background: var(--erp-color-superficie); color: var(--erp-color-texto); }
.filtros-pipeline :deep(.filtros-base) { flex-basis: 100%; }
</style>
