<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import PaginaDetalle from '@/compartido/componentes/crud/PaginaDetalle.vue'
import { useContextoLlamadaCotizacion } from '../../composables/useContextoLlamadaCotizacion'
import VistaLlamadas from '../VistaLlamadas.vue'

const ruta = useRoute()
const id = computed(() => ruta.params.id)
const { consulta, cargar, errorDisponibilidad } = useContextoLlamadaCotizacion(id)
</script>

<template>
  <VistaLlamadas v-if="consulta.registro.value" :key="id" :cotizacion="consulta.registro.value.cotizacion" />
  <PaginaDetalle v-else clave-titulo="crm.llamadas.cotizacion.relacionadas"
    :consulta="consulta" :error-carga="errorDisponibilidad" :permitir-reintentar-carga="!errorDisponibilidad"
    :mostrar-recargar="!errorDisponibilidad" :regresar="{ name: 'crm-cotizacion-detalle', params: { id } }"
    @reintentar-carga="cargar" />
</template>
