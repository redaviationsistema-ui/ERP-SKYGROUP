<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import PaginaDetalle from '@/compartido/componentes/crud/PaginaDetalle.vue'
import TablaDatos from '@/compartido/componentes/tablas/TablaDatos.vue'
import { useCotizacionesCrm } from '../../composables/useCotizacionesCrm'

const ruta = useRoute()
const { t } = useI18n()
const id = computed(() => ruta.params.id)
const { consulta, cargar, puedeCargar, errorDisponibilidad } = useCotizacionesCrm({ modo: 'partidas', id })
const decimales = ['cantidad', 'precioUnitario', 'valorOriginal', 'valorIntercambio', 'valorNucleo']
const campos = ['numeroParte', 'inventarioId', 'descripcion', 'aeronave', 'codigo', 'codigoCondicion', 'unidadMedida',
  'cantidad', 'entrega', ...decimales.slice(1), 'tipoCertificado']
const columnas = campos.map((campo) => ({ identificador: campo, campo, claveTitulo: `crm.cotizaciones.campos.${campo}` }))
const filas = computed(() => (consulta.registro.value?.partidas ?? []).map((partida, indice) => ({ ...partida, id: indice + 1 })))
function mostrar(valor) {
  if (valor === '') return t('crm.cotizaciones.valorVacio')
  if (valor === null) return t('crm.cotizaciones.valorNulo')
  return valor ?? '—'
}
</script>

<template>
  <PaginaDetalle clave-titulo="crm.cotizaciones.partidas" :referencia="id" :consulta="consulta" :error-carga="errorDisponibilidad"
    :configuracion="{ campos: [] }" :mostrar-recargar="puedeCargar" :permitir-reintentar-carga="puedeCargar"
    :regresar="{ name: 'crm-cotizacion-detalle', params: { id } }" @reintentar-carga="cargar">
    <template #contenido-adicional="{ registro }">
      <template v-if="registro">
        <p>{{ registro.folio }} · {{ registro.moneda ?? t('crm.cotizaciones.monedaNoConfirmada') }}</p>
        <p v-if="!filas.length" role="status">{{ t('crm.cotizaciones.sinPartidas') }}</p>
        <TablaDatos v-else :registros="filas" :columnas="columnas" :etiqueta="t('crm.cotizaciones.partidas')">
          <template v-for="campo in decimales" :key="campo" #[`celda-${campo}`]="{ valor }">
            {{ mostrar(valor?.decimal ?? valor?.original) }}
          </template>
        </TablaDatos>
      </template>
    </template>
  </PaginaDetalle>
</template>
