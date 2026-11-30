<script setup>
import { onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import PaginaDetalle from '@/compartido/componentes/crud/PaginaDetalle.vue'
import { useEmpresas } from '../../composables/useEmpresas'
import { empresasDetalle } from '../../configuraciones/empresas-detalle.configuracion'
import { useEstadoEmpresas } from './comun'
import { useRouter } from 'vue-router'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'

const ruta = useRoute()
const { t } = useI18n()
const { demostracion, disponible } = useEstadoEmpresas()
const router = useRouter()
const consulta = useEmpresas({ modo: 'registro' })
function abrirHistorial() {
  if (consulta.registro.value?.id) void router.push({ name: 'crm-historial-entidad', params: { tipo: 'empresas', id: String(consulta.registro.value.id) } })
}
onMounted(() => { if (disponible.value) void consulta.consultar(ruta.params.id).catch(() => {}) })
</script>

<template>
  <PaginaDetalle clave-titulo="crm.empresas.detalle.titulo" :referencia="ruta.params.id" :consulta="consulta" :configuracion="empresasDetalle" :error-carga="consulta.error.value" :mostrar-editar="demostracion" :editar="{ name: 'crm-empresa-editar', params: { id: ruta.params.id } }" @reintentar-carga="consulta.consultar(ruta.params.id)">
    <template #acciones>
      <BotonBase :etiqueta="t('crm.historial.verHistorialEntidad')" variante="secundario" :deshabilitado="!consulta.registro.value?.id" @click="abrirHistorial" />
    </template>
    <template #contenido-adicional="{ registro }">
      <p v-if="demostracion" class="crm-demostracion" role="status">{{ t('crm.empresas.demostracion') }}</p>
      <section v-if="registro" class="crm-relaciones"><h2>{{ t('crm.empresas.relaciones.titulo') }}</h2><p>{{ t('crm.empresas.relaciones.pendientes') }}</p></section>
    </template>
  </PaginaDetalle>
</template>

<style scoped>
.crm-demostracion { width: fit-content; padding: .25rem .5rem; border-radius: var(--erp-radio-sm); background: var(--erp-color-superficie-secundaria); }
.crm-relaciones { display: grid; gap: var(--erp-espacio-2); padding: var(--erp-padding-contenedor); border: 1px solid var(--erp-color-borde); border-radius: var(--erp-radio-md); }
.crm-relaciones h2, .crm-relaciones p { margin: 0; }
</style>
