<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import ControlPermiso from '@/compartido/componentes/seguridad/ControlPermiso.vue'
import PaginaDetalle from '@/compartido/componentes/crud/PaginaDetalle.vue'
import ConfirmacionAccion from '@/compartido/componentes/crud/ConfirmacionAccion.vue'
import AlertaBase from '@/compartido/componentes/notificaciones/AlertaBase.vue'
import { useLineasNegocio } from '../../composables/useLineasNegocio'
import { useEstadoCrm } from '../../composables/useEstadoCrm'
import { PERMISOS_LINEAS_NEGOCIO, lineasNegocioDetalle } from '../../configuraciones/lineas-negocio.configuracion'
import { servicioLineasNegocio } from '../../servicios'

const ruta = useRoute()
const router = useRouter()
const { t } = useI18n()
const { demostracion } = useEstadoCrm()
const disponible = computed(() => demostracion.value || servicioLineasNegocio.disponible)
const linea = useLineasNegocio({ modo: 'registro' })
const confirmarDesactivacion = ref(false)
const desactivando = ref(false)
const errorDesactivacion = ref(null)
const errorCarga = computed(() => !disponible.value
  ? { tipo: 'disponibilidad', claveMensaje: 'crm.lineasNegocio.noDisponible' }
  : linea.error.value)
const registro = computed(() => linea.registro.value)
const etiquetaActivo = computed(() => registro.value?.activo ? t('crm.lineasNegocio.estadoActivo') : t('crm.lineasNegocio.estadoInactivo'))

function consultar() { if (disponible.value) void linea.consultar(ruta.params.id).catch(() => {}) }
async function desactivar() {
  if (!registro.value?.activo || desactivando.value) return
  desactivando.value = true
  errorDesactivacion.value = null
  try {
    await servicioLineasNegocio.desactivar(ruta.params.id)
    confirmarDesactivacion.value = false
    await consultar()
  } catch (error) {
    errorDesactivacion.value = error
  } finally {
    desactivando.value = false
  }
}

onMounted(consultar)
</script>

<template>
  <PaginaDetalle
    clave-titulo="crm.lineasNegocio.detalle.titulo"
    :referencia="ruta.params.id"
    :consulta="linea"
    :configuracion="lineasNegocioDetalle"
    :error-carga="errorCarga"
    :mostrar-editar="false"
    @reintentar-carga="consultar"
  >
    <template #acciones>
      <span v-if="demostracion" class="linea-negocio__demo" role="status">{{ t('crm.empresas.demostracion') }}</span>
      <ControlPermiso :permiso="PERMISOS_LINEAS_NEGOCIO.editar" alcance-empresarial="empresa" requiere-contexto-empresarial>
        <template #default><BotonBase :etiqueta="t('crm.lineasNegocio.editar.accion')" variante="secundario" :deshabilitado="!disponible" @click="router.push({ name: 'crm-linea-negocio-editar', params: { id: ruta.params.id } })" /></template>
      </ControlPermiso>
      <ControlPermiso :permiso="PERMISOS_LINEAS_NEGOCIO.desactivar" alcance-empresarial="empresa" requiere-contexto-empresarial>
        <template #default><BotonBase v-if="registro?.activo" :etiqueta="t('crm.lineasNegocio.desactivar.accion')" variante="secundario" apariencia="contorno" :deshabilitado="!disponible || desactivando" @click="confirmarDesactivacion = true" /></template>
      </ControlPermiso>
    </template>
    <template #campo-activo><span data-testid="linea-negocio-activo">{{ etiquetaActivo }}</span></template>
    <template #contenido-adicional><AlertaBase v-if="errorDesactivacion" variante="error" :mensaje="t('crm.lineasNegocio.errorDesactivar')" /></template>
  </PaginaDetalle>
  <ConfirmacionAccion
    v-model="confirmarDesactivacion"
    accion="desactivar"
    :identificador="ruta.params.id"
    :titulo="t('crm.lineasNegocio.desactivar.confirmacionTitulo')"
    :descripcion="t('crm.lineasNegocio.desactivar.confirmacionDescripcion')"
    :etiqueta-confirmar="t('crm.lineasNegocio.desactivar.accion')"
    :ejecutando="desactivando"
    @confirmar="desactivar"
  />
</template>

<style scoped>
.linea-negocio__demo { align-self: center; padding: var(--erp-espacio-1) var(--erp-espacio-2); border-radius: var(--erp-radio-sm); background: var(--erp-color-superficie-secundaria); font-size: var(--erp-texto-sm); }
</style>
