<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import PaginaDetalle from '@/compartido/componentes/crud/PaginaDetalle.vue'
import TablaDatos from '@/compartido/componentes/tablas/TablaDatos.vue'
import { useFormatosRegionales } from '@/compartido/composables/useFormatosRegionales'
import { useAsignacionesCotizacion } from '../../composables/useAsignacionesCotizacion'

const { t } = useI18n()
const { formatearFechaHora } = useFormatosRegionales()
const ruta = useRoute()
const id = computed(() => ruta.params.id)
const { consulta, cargar, errorDisponibilidad } = useAsignacionesCotizacion(id, 'historial')
const columnas = [
  ['fecha', 'fecha'], ['responsable', 'ejecutivo.nombre'], ['anterior', 'responsableAnterior.nombre'],
  ['usuario', 'usuario.nombre'], ['motivo', 'motivo'], ['estado', 'estado'],
].map(([identificador, campo]) => ({ identificador, campo, claveTitulo: `crm.asignacionesCotizacion.${identificador}` }))
</script>

<template>
  <PaginaDetalle clave-titulo="crm.asignacionesCotizacion.historial" :referencia="id" :consulta="consulta"
    :error-carga="errorDisponibilidad" :permitir-reintentar-carga="!errorDisponibilidad" :mostrar-recargar="false"
    :regresar="{ name: 'crm-cotizacion-detalle', params: { id } }" @reintentar-carga="cargar">
    <template #contenido-adicional="{ registro }">
      <template v-if="registro">
        <p>{{ registro.folio ?? registro.id }}</p>
        <p v-if="!registro.historial.length" role="status">{{ t('crm.asignacionesCotizacion.sinHistorial') }}</p>
        <TablaDatos v-else :registros="registro.historial" :columnas="columnas" :etiqueta="t('crm.asignacionesCotizacion.historial')">
          <template #celda-fecha="{ valor }">{{ formatearFechaHora(valor) }}</template>
          <template #celda-estado="{ valor }">{{ t(`crm.asignacionesCotizacion.${valor}`) }}</template>
        </TablaDatos>
      </template>
    </template>
  </PaginaDetalle>
</template>
