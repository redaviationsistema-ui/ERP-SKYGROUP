<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import PaginaDetalle from '@/compartido/componentes/crud/PaginaDetalle.vue'
import ConfirmacionAccion from '@/compartido/componentes/crud/ConfirmacionAccion.vue'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import AlertaBase from '@/compartido/componentes/notificaciones/AlertaBase.vue'
import { useAutorizacion } from '@/compartido/composables/useAutorizacion'
import { useNotificaciones } from '@/compartido/composables/useNotificaciones'
import { useSesion } from '@/compartido/composables/useSesion'
import { esIdentificadorRecurso } from '@/compartido/contratos/recursos.contratos'
import { REQUISITOS_PARTES, detalleParte } from '../../configuraciones/partes-inventario.configuracion'
import { useRecursoInventario } from '../../composables/useRecursoInventario'

const ruta = useRoute()
const router = useRouter()
const { t } = useI18n()
const { puede } = useAutorizacion()
const { contextoEmpresarial } = useSesion()
const { notificarExito, notificarErrorApi } = useNotificaciones()
const parte = useRecursoInventario('partes')
const registro = parte.registro
const demostracion = computed(() => parte.disponibilidad.value === 'demostracion')
const disponible = computed(() => demostracion.value || parte.disponibilidad.value === 'configurado')
const consultable = computed(() => disponible.value && esIdentificadorRecurso(ruta.params.id))
const errorCarga = computed(() => disponible.value ? registro.error.value
  : { tipo: 'disponibilidad', claveMensaje: 'inventario.servicioNoDisponible' })
const errorConsulta = computed(() => disponible.value && !consultable.value
  ? { tipo: 'noEncontrado', claveMensaje: 'errores.api.recursoNoEncontrado' } : errorCarga.value)
const confirmar = ref(false)
const desactivando = ref(false)
const coincidencias = ref(false)

async function cargar() {
  coincidencias.value = false
  if (!consultable.value || ruta.name !== 'inventario-parte-detalle') {
    registro.restablecer()
    return
  }
  const respuesta = await registro.consultar(ruta.params.id)
  if (respuesta) coincidencias.value = respuesta.coincidencias === true
}
watch([() => ruta.params.id, contextoEmpresarial, disponible], () => {
  confirmar.value = false
  void cargar()
}, { immediate: true })

async function desactivar() {
  if (!demostracion.value || !puede(REQUISITOS_PARTES.desactivar) || desactivando.value || registro.registro.value?.activo !== true) return
  const id = ruta.params.id
  const contexto = contextoEmpresarial.value
  const vigente = () => ruta.name === 'inventario-parte-detalle' && ruta.params.id === id && contextoEmpresarial.value === contexto
  desactivando.value = true
  try {
    await parte.desactivar(id)
    if (!vigente()) return
    confirmar.value = false
    await cargar()
    if (vigente()) notificarExito({ mensaje: t('inventario.partes.desactivada') })
  } catch (error) {
    if (vigente() && !error?.api?.cancelado) notificarErrorApi(error)
  } finally {
    desactivando.value = false
  }
}
</script>

<template>
  <PaginaDetalle clave-titulo="inventario.partes.detalle" :consulta="registro" :referencia="ruta.params.id"
    :configuracion="detalleParte" :error-carga="errorConsulta" :mostrar-recargar="consultable"
    :permitir-reintentar-carga="consultable" :regresar="{ name: 'inventario-partes' }" @reintentar-carga="cargar">
    <template #acciones>
      <span v-if="demostracion" role="status">{{ t('inventario.partes.demostracion') }}</span>
      <BotonBase v-if="demostracion && registro.registro.value && puede(REQUISITOS_PARTES.editar)"
        :etiqueta="t('inventario.partes.editar')" @click="router.push({ name: 'inventario-parte-editar', params: { id: ruta.params.id } })" />
      <BotonBase v-if="demostracion && registro.registro.value?.activo === true && puede(REQUISITOS_PARTES.desactivar)"
        :etiqueta="t('inventario.partes.desactivar')" apariencia="contorno" variante="secundario"
        :deshabilitado="desactivando" @click="confirmar = true" />
    </template>
    <template #resumen>
      <AlertaBase v-if="coincidencias" variante="advertencia" :mensaje="t('inventario.partes.coincidencias')" />
    </template>
    <template #campo-activo="{ valor }">
      {{ t(valor == null ? 'estados.noDisponible' : valor ? 'inventario.partes.activo' : 'inventario.partes.inactivo') }}
    </template>
    <template #campo-referenciasAlternativas="{ valor }">{{ valor?.join(', ') || '—' }}</template>
    <template #default>
      <p class="referencias-pendientes">{{ t('inventario.partes.seccionesPendientes') }}</p>
    </template>
  </PaginaDetalle>
  <ConfirmacionAccion v-model="confirmar" accion="desactivar" :identificador="ruta.params.id"
    :titulo="t('inventario.partes.confirmacionTitulo')" :descripcion="t('inventario.partes.confirmacionDescripcion')"
    :etiqueta-confirmar="t('inventario.partes.desactivar')" :ejecutando="desactivando" @confirmar="desactivar" />
</template>

<style scoped>
.referencias-pendientes { color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-sm); }
</style>
