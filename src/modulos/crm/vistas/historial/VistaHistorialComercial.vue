<script setup>
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import EstadoSolicitud from '@/compartido/componentes/estados/EstadoSolicitud.vue'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import FiltrosHistorial from '../../componentes/historial/FiltrosHistorial.vue'
import CronologiaComercial from '../../componentes/historial/CronologiaComercial.vue'
import { useHistorialComercial } from '../../composables/useHistorialComercial'

defineOptions({ name: 'VistaHistorialComercial' })
const { t } = useI18n({ useScope: 'global' })
const router = useRouter()
const historial = useHistorialComercial()
function aplicar(filtros) { void historial.aplicarFiltros(filtros) }
function limpiar() { void historial.aplicarFiltros({ desde: undefined, hasta: undefined, tipo: undefined, recurso: undefined, search: undefined }) }
</script>

<template>
  <main class="vista-historial">
    <header class="vista-historial__encabezado"><div><h1>{{ t('crm.historial.titulo') }}</h1><p>{{ t('crm.historial.descripcion') }}</p></div><BotonBase variante="secundario" :etiqueta="t('crm.historial.volverCrm')" @click="router.push({ name: 'crm' })" /></header>
    <FiltrosHistorial :valores="historial.filtros.value" @filtrar="aplicar" @restablecer="limpiar" />
    <EstadoSolicitud :estado="historial.estado.value" :datos="historial.eventos.value" :error="historial.error.value">
      <template #default><CronologiaComercial :eventos="historial.eventos.value" /></template>
      <template #vacio><p role="status">{{ t('crm.historial.sinEventos') }}</p></template>
      <template #error><p role="alert">{{ t(historial.error.value?.api?.claveMensaje ?? 'crm.historial.noDisponible') }}</p><BotonBase variante="secundario" :etiqueta="t('crm.historial.reintentar')" @click="historial.cargar" /></template>
    </EstadoSolicitud>
    <nav v-if="historial.paginacion.value" class="vista-historial__paginacion" :aria-label="t('crm.historial.paginacion')">
      <span>{{ t('crm.historial.resultados', { desde: historial.paginacion.value.desde, hasta: historial.paginacion.value.hasta, total: historial.paginacion.value.total }) }}</span>
      <BotonBase variante="secundario" :etiqueta="t('crm.historial.anterior')" :deshabilitado="!historial.paginacion.value.tieneAnterior" @click="historial.cambiarPagina(historial.paginacion.value.paginaActual - 1)" />
      <span>{{ historial.paginacion.value.paginaActual }} / {{ historial.paginacion.value.ultimaPagina }}</span>
      <BotonBase variante="secundario" :etiqueta="t('crm.historial.siguiente')" :deshabilitado="!historial.paginacion.value.tieneSiguiente" @click="historial.cambiarPagina(historial.paginacion.value.paginaActual + 1)" />
    </nav>
  </main>
</template>

<style scoped>
.vista-historial { display: grid; gap: var(--erp-espacio-4); }
.vista-historial__encabezado { display: flex; align-items: start; justify-content: space-between; gap: var(--erp-espacio-3); flex-wrap: wrap; }
.vista-historial__encabezado h1, .vista-historial__encabezado p { margin: 0; }
.vista-historial__paginacion { display: flex; align-items: center; gap: var(--erp-espacio-2); flex-wrap: wrap; }
</style>
