<script setup>
import { watch } from 'vue'
import { useI18n } from 'vue-i18n'
import EntradaTexto from '../formularios/EntradaTexto.vue'
import BotonIcono from '../botones/BotonIcono.vue'

const propiedades = defineProps({
  modelo: { type: Object, required: true },
  manual: Boolean,
  deshabilitado: Boolean,
})
const emitir = defineEmits(['aplicar'])
const { t } = useI18n()
watch(() => propiedades.modelo.terminoAplicado.value, (termino) => emitir('aplicar', termino))
watch(() => propiedades.deshabilitado, (deshabilitado) => { if (deshabilitado) propiedades.modelo.cancelarBusqueda() })
</script>

<template>
  <form class="busqueda-base" role="search" @submit.prevent="!deshabilitado && modelo.aplicarBusqueda()">
    <EntradaTexto :model-value="modelo.termino.value" :etiqueta="t('acciones.buscar')" tipo="busqueda" icono="buscar"
      :deshabilitado="deshabilitado" :aria-busy="modelo.buscando.value"
      @update:model-value="modelo.establecerTermino($event, { aplicar: !manual })" />
    <BotonIcono v-if="modelo.termino.value" :etiqueta="t('filtros.limpiarBusqueda')" icono="cerrar"
      :deshabilitado="deshabilitado" @click="modelo.limpiarBusqueda()" />
  </form>
</template>

<style scoped>
.busqueda-base { display: flex; align-items: end; gap: var(--erp-separacion-elementos); min-width: 0; }
.busqueda-base > :first-child { flex: 1; }
</style>
