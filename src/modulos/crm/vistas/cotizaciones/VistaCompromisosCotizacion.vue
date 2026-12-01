<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import PaginaDetalle from '@/compartido/componentes/crud/PaginaDetalle.vue'
import ListadoComercialExtendido from '../ListadoComercialExtendido.vue'
import ListadoTareas from '../tareas/ListadoTareas.vue'
import { useContextoCompromisoCotizacion } from '../../composables/useContextoCompromisoCotizacion'

const props = defineProps({ recurso: { type: String, required: true } })
const ruta = useRoute()
const id = computed(() => ruta.params.id)
const { datos, cargando, error } = useContextoCompromisoCotizacion(() => props.recurso, { cotizacion: id })
const consulta = { cargando }
</script>

<template>
  <template v-if="datos?.cotizacion">
    <ListadoTareas v-if="recurso === 'tareas'" :key="id" :cotizacion="datos.cotizacion" />
    <ListadoComercialExtendido v-else :key="id" recurso="seguimientos" :cotizacion="datos.cotizacion" />
  </template>
  <PaginaDetalle v-else :clave-titulo="`crm.compromisosCotizacion.${recurso}`"
    :consulta="consulta" :error-carga="error" :mostrar-recargar="false" :permitir-reintentar-carga="false"
    :regresar="{ name: 'crm-cotizacion-detalle', params: { id } }" />
</template>
