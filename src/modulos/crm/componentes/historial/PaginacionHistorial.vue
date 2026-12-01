<script setup>
import { useI18n } from 'vue-i18n'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'

defineProps({ paginacion: { type: Object, default: null } })
const emitir = defineEmits(['cambiar'])
const { t } = useI18n()
</script>

<template>
  <nav v-if="paginacion" class="paginacion-historial" :aria-label="t('crm.historial.paginacion')">
    <span>{{ t('crm.historial.resultados', { desde: paginacion.desde, hasta: paginacion.hasta, total: paginacion.total }) }}</span>
    <BotonBase :etiqueta="t('crm.historial.anterior')" variante="secundario" :deshabilitado="!paginacion.tieneAnterior" @click="emitir('cambiar', paginacion.paginaActual - 1)" />
    <span>{{ paginacion.paginaActual }} / {{ paginacion.ultimaPagina }}</span>
    <BotonBase :etiqueta="t('crm.historial.siguiente')" variante="secundario" :deshabilitado="!paginacion.tieneSiguiente" @click="emitir('cambiar', paginacion.paginaActual + 1)" />
  </nav>
</template>

<style scoped>
.paginacion-historial { display: flex; align-items: center; gap: var(--erp-espacio-2); flex-wrap: wrap; }
</style>
