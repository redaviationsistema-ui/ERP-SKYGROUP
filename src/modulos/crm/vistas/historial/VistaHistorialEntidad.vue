<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import EstadoSolicitud from '@/compartido/componentes/estados/EstadoSolicitud.vue'
import PaginacionHistorial from '../../componentes/historial/PaginacionHistorial.vue'
import { useCotizacionesCrm } from '../../composables/useCotizacionesCrm'
import { etiquetaRecursoHistorial } from '../../configuraciones/historial-comercial.configuracion'
import { IdentificadorCrmSchema } from '../../contratos/crm.contratos'
import CronologiaComercial from '../../componentes/historial/CronologiaComercial.vue'
import FiltrosHistorial from '../../componentes/historial/FiltrosHistorial.vue'
import { useHistorialComercial } from '../../composables/useHistorialComercial'
import { TipoEntidadHistorialSchema } from '../../contratos/historial-comercial.contratos'

const props = defineProps({ cotizacion: Boolean })
const ruta = useRoute()
const router = useRouter()
const { t } = useI18n({ useScope: 'global' })
const tipo = computed(() => props.cotizacion ? 'cotizaciones' : String(ruta.params.tipo ?? ''))
const id = computed(() => String(ruta.params.id ?? ''))
const referenciaValida = computed(() => TipoEntidadHistorialSchema.safeParse(tipo.value).success && IdentificadorCrmSchema.safeParse(id.value).success)
const recursoCotizacion = props.cotizacion ? useCotizacionesCrm({ modo: 'detalle', id }) : null
const registro = computed(() => recursoCotizacion?.consulta.registro.value)
const historial = useHistorialComercial({ entidadTipo: tipo, entidadId: id })
function aplicar(filtros) { void historial.aplicarFiltros(filtros) }
function limpiar() { void historial.aplicarFiltros({ desde: undefined, hasta: undefined, tipo: undefined, recurso: undefined, responsableId: undefined, folio: undefined, search: undefined }) }
</script>

<template>
  <main class="historial-entidad">
    <header>
      <div>
        <h1>{{ t(cotizacion ? 'crm.historial.cotizacion.titulo' : 'crm.historial.entidad.titulo') }}</h1>
        <p>{{ referenciaValida ? t(etiquetaRecursoHistorial(tipo)) : t('crm.historial.entidad.referenciaInvalida') }} · {{ registro?.folio ?? id }}</p>
      </div>
      <BotonBase variante="secundario" :etiqueta="t(cotizacion ? 'crm.cotizaciones.detalle' : 'crm.historial.volver')"
        @click="router.push(cotizacion ? { name: 'crm-cotizacion-detalle', params: { id } } : { name: 'crm-historial' })" />
    </header>
    <section v-if="cotizacion && registro?.descripcionValidacion" class="historial-entidad__origen">
      <h2>{{ t('crm.historial.cotizacion.observacionOrigen') }}</h2>
      <p>{{ registro.descripcionValidacion }}</p>
    </section>
    <p v-if="!referenciaValida" role="alert">{{ t('crm.historial.entidad.referenciaInvalida') }}</p>
    <template v-else>
      <FiltrosHistorial entidad-fija :por-folio="tipo === 'cotizaciones'" :valores="historial.filtros.value" @filtrar="aplicar" @restablecer="limpiar" />
      <EstadoSolicitud :estado="historial.estado.value" :datos="historial.eventos.value" :error="historial.error.value">
        <template #default><CronologiaComercial :eventos="historial.eventos.value" /></template>
        <template #vacio><p role="status">{{ t('crm.historial.sinEventos') }}</p></template>
        <template #error><p role="alert">{{ t(historial.error.value?.api?.claveMensaje ?? 'crm.historial.noDisponible') }}</p></template>
      </EstadoSolicitud>
      <PaginacionHistorial :paginacion="historial.paginacion.value" @cambiar="historial.cambiarPagina" />
    </template>
  </main>
</template>

<style scoped>
.historial-entidad { display: grid; gap: var(--erp-espacio-4); }
.historial-entidad header { display: flex; justify-content: space-between; align-items: start; gap: var(--erp-espacio-3); flex-wrap: wrap; }
.historial-entidad h1, .historial-entidad h2, .historial-entidad p { margin: 0; }
.historial-entidad__origen { display: grid; gap: var(--erp-espacio-2); padding: var(--erp-padding-contenedor); border: 1px solid var(--erp-color-borde); border-radius: var(--erp-radio-md); }
.historial-entidad__origen p { white-space: pre-wrap; overflow-wrap: anywhere; }
</style>
