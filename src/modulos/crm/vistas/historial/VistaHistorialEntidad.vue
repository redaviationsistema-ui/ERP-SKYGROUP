<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import EstadoSolicitud from '@/compartido/componentes/estados/EstadoSolicitud.vue'
import CronologiaComercial from '../../componentes/historial/CronologiaComercial.vue'
import FiltrosHistorial from '../../componentes/historial/FiltrosHistorial.vue'
import { useHistorialComercial } from '../../composables/useHistorialComercial'
import { TipoEntidadHistorialSchema } from '../../contratos/historial-comercial.contratos'

const ruta = useRoute()
const router = useRouter()
const { t } = useI18n({ useScope: 'global' })
const tipo = computed(() => String(ruta.params.tipo ?? ''))
const id = computed(() => String(ruta.params.id ?? ''))
const referenciaValida = computed(() => TipoEntidadHistorialSchema.safeParse(tipo.value).success && /^[\w-]{1,160}$/.test(id.value))
const historial = useHistorialComercial({ entidadTipo: tipo, entidadId: id })
function aplicar(filtros) { void historial.aplicarFiltros(filtros) }
function limpiar() { void historial.aplicarFiltros({ desde: undefined, hasta: undefined, tipo: undefined, recurso: undefined, responsableId: undefined, search: undefined }) }
</script>

<template>
  <main class="historial-entidad">
    <header><div><h1>{{ t('crm.historial.entidad.titulo') }}</h1><p>{{ referenciaValida ? t(`crm.recursos.${tipo}`) : t('crm.historial.entidad.referenciaInvalida') }} · {{ id }}</p></div><BotonBase variante="secundario" :etiqueta="t('crm.historial.volver')" @click="router.push({ name: 'crm-historial' })" /></header>
    <p v-if="!referenciaValida" role="alert">{{ t('crm.historial.entidad.referenciaInvalida') }}</p>
    <template v-else>
      <FiltrosHistorial :valores="historial.filtros.value" @filtrar="aplicar" @restablecer="limpiar" />
      <EstadoSolicitud :estado="historial.estado.value" :datos="historial.eventos.value" :error="historial.error.value">
        <template #default><CronologiaComercial :eventos="historial.eventos.value" /></template>
        <template #vacio><p role="status">{{ t('crm.historial.sinEventos') }}</p></template>
        <template #error><p role="alert">{{ t(historial.error.value?.api?.claveMensaje ?? 'crm.historial.noDisponible') }}</p></template>
      </EstadoSolicitud>
    </template>
  </main>
</template>

<style scoped>
.historial-entidad { display: grid; gap: var(--erp-espacio-4); }
.historial-entidad header { display: flex; justify-content: space-between; align-items: start; gap: var(--erp-espacio-3); flex-wrap: wrap; }
.historial-entidad h1, .historial-entidad p { margin: 0; }
</style>
