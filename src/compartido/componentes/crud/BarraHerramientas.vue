<script setup>
import { useI18n } from 'vue-i18n'
import BarraAcciones from '../botones/BarraAcciones.vue'
import BotonBase from '../botones/BotonBase.vue'
import BotonIcono from '../botones/BotonIcono.vue'
import BusquedaBase from '../filtros/BusquedaBase.vue'

defineProps({
  busqueda: Object,
  busquedaManual: Boolean,
  cantidadFiltros: Number,
  cantidadSeleccionada: Number,
  idFiltros: String,
  deshabilitada: Boolean,
  permitirRecargar: Boolean,
})
const abierto = defineModel('filtrosAbiertos', { type: Boolean, default: false })
const emitir = defineEmits(['buscar', 'recargar'])
const { t } = useI18n()
</script>

<template>
  <div class="barra-herramientas">
    <BusquedaBase v-if="busqueda" :modelo="busqueda" :manual="busquedaManual" :deshabilitado="deshabilitada" @aplicar="emitir('buscar', $event)" />
    <BarraAcciones alineacion="inicio">
      <BotonBase v-if="idFiltros" icono="filtrar" apariencia="contorno" variante="secundario"
        :aria-controls="idFiltros" :aria-expanded="abierto" @click="abierto = !abierto">
        {{ t('filtros.titulo') }}<span v-if="cantidadFiltros"> ({{ cantidadFiltros }})</span>
      </BotonBase>
      <BotonIcono v-if="permitirRecargar" icono="actualizar" :etiqueta="t('filtros.recargar')"
        :deshabilitado="deshabilitada" @click="emitir('recargar')" />
      <slot />
      <span v-if="cantidadSeleccionada !== undefined" role="status">{{ t('tabla.seleccionados', { cantidad: cantidadSeleccionada }, cantidadSeleccionada) }}</span>
    </BarraAcciones>
  </div>
</template>

<style scoped>
.barra-herramientas { display: flex; flex-wrap: wrap; align-items: end; gap: var(--erp-separacion-elementos); min-width: 0; }
.barra-herramientas > :first-child { max-width: 100%; }
</style>
