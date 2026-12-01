<script setup>
import { computed, defineAsyncComponent, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { autorizarEnSesionActual } from '@/compartido/composables/useAutorizacion'
import EntradaTexto from '@/compartido/componentes/formularios/EntradaTexto.vue'
import { useEstadoCrm } from '../../composables/useEstadoCrm'
import { moduloCrm } from '../../modulo'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import ControlPermiso from '@/compartido/componentes/seguridad/ControlPermiso.vue'
import PaginaDetalle from '@/compartido/componentes/crud/PaginaDetalle.vue'
import { useCatalogoLineasSolicitud } from '../../composables/useCatalogoLineasSolicitud'
import { useSolicitudesComerciales } from '../../composables/useSolicitudesComerciales'
import { servicioSolicitudesComerciales } from '../../servicios'
import { PERMISOS_SOLICITUDES_COMERCIALES, solicitudesComercialesDetalle } from '../../configuraciones/solicitudes-comerciales.configuracion'

const CotizacionesRelacionadas = defineAsyncComponent(() => import('../../componentes/CotizacionesRelacionadas.vue'))
const ruta = useRoute()
const router = useRouter()
const { t } = useI18n()
const catalogo = useCatalogoLineasSolicitud({ incluirInactivas: true })
const { sesion } = useEstadoCrm()
const referencias = [
  { campo: 'prospectoId', ruta: 'crm-prospecto-detalle', clave: 'crm.solicitudesComerciales.campos.prospectoId' },
  { campo: 'oportunidadId', ruta: 'crm-oportunidad-detalle', clave: 'crm.solicitudesComerciales.campos.oportunidadId' },
]
const borrador = ref({})
const guardando = ref(false)
const mensajeVinculo = ref('')
const puedeConsultarRelaciones = computed(() => autorizarEnSesionActual(moduloCrm.requisitosAutorizacion))
const servicioVinculosDisponible = computed(() => catalogo.demostracion.value)
const puedeVincular = computed(() => servicioVinculosDisponible.value && puedeConsultarRelaciones.value
  && autorizarEnSesionActual({ permiso: PERMISOS_SOLICITUDES_COMERCIALES.editar, alcanceEmpresarial: 'empresa' }))
const disponible = computed(() => catalogo.demostracion.value || servicioSolicitudesComerciales.disponible)
const solicitud = useSolicitudesComerciales({ modo: 'registro' })
const lineaNombre = computed(() => catalogo.nombreLinea(registro.value?.lineaNegocioId))
const errorCarga = computed(() => !disponible.value ? { tipo: 'disponibilidad', claveMensaje: 'crm.solicitudesComerciales.noDisponible' } : solicitud.error.value)
const registro = computed(() => solicitud.registro.value)
watch(registro, (datos) => {
  borrador.value = Object.fromEntries(referencias.map(({ campo }) => [campo, String(datos?.[campo] ?? '')]))
}, { immediate: true })
const cambios = computed(() => Object.fromEntries(referencias.flatMap(({ campo }) => {
  const valor = (borrador.value[campo] ?? '').trim()
  return valor === String(registro.value?.[campo] ?? '') ? [] : [[campo, valor || null]]
})))
async function consultar() {
  if (disponible.value) await solicitud.consultar(ruta.params.id).catch(() => {})
}
async function guardarVinculos() {
  if (!puedeVincular.value || !registro.value || guardando.value || !Object.keys(cambios.value).length) return
  const id = registro.value.id
  const contexto = sesion.contextoEmpresarial.value
  const vigente = () => sesion.contextoEmpresarial.value === contexto && String(ruta.params.id) === String(id)
  guardando.value = true
  mensajeVinculo.value = ''
  try {
    await servicioSolicitudesComerciales.actualizarParcial(id, cambios.value)
    if (!vigente()) return
    await consultar()
    if (vigente()) mensajeVinculo.value = 'crm.clasificacion.vinculosGuardados'
  } catch (error) {
    if (vigente()) mensajeVinculo.value = error.api?.claveMensaje ?? 'crm.validaciones.relacionNoDisponible'
  } finally {
    guardando.value = false
  }
}
watch(() => [ruta.params.id, sesion.contextoEmpresarial.value], () => {
  mensajeVinculo.value = ''
  void consultar()
})
function etiqueta(clave, valor) { return t(`crm.solicitudesComerciales.opciones.${clave}.${valor}`) }
onMounted(consultar)
</script>

<template>
  <PaginaDetalle
    clave-titulo="crm.solicitudesComerciales.detalle.titulo" :referencia="ruta.params.id"
    :consulta="solicitud" :configuracion="solicitudesComercialesDetalle"
    :error-carga="errorCarga" :mostrar-editar="false" @reintentar-carga="consultar"
  >
    <template #acciones>
      <span v-if="catalogo.demostracion.value" class="solicitud__demo" role="status">{{ t('crm.empresas.demostracion') }}</span>
      <ControlPermiso :permiso="PERMISOS_SOLICITUDES_COMERCIALES.editar" alcance-empresarial="empresa" requiere-contexto-empresarial>
        <template #default><BotonBase :etiqueta="t('crm.solicitudesComerciales.editar.accion')" variante="secundario" :deshabilitado="!disponible" @click="router.push({ name: 'crm-solicitud-comercial-editar', params: { id: ruta.params.id } })" /></template>
      </ControlPermiso>
    </template>
    <template #campo-lineaNegocio="{ valor }">{{ lineaNombre || valor }}</template>
    <template #campo-canal="{ valor }">{{ etiqueta('canal', valor) }}</template>
    <template #campo-estadoAtencion="{ valor }">{{ etiqueta('estado', valor) }}</template>
    <template #campo-prioridad="{ valor }">{{ etiqueta('prioridad', valor) }}</template>
    <template v-for="referencia in referencias" :key="referencia.campo" #[`campo-${referencia.campo}`]="{ valor }">
      <RouterLink v-if="valor != null && puedeConsultarRelaciones" :to="{ name: referencia.ruta, params: { id: valor } }">{{ valor }}</RouterLink>
      <span v-else>{{ valor ?? '—' }}</span>
    </template>
    <template #contenido-adicional="{ registro: datos }">
      <CotizacionesRelacionadas v-if="datos" campo="solicitudComercialId" :id="datos.id" />
      <section v-if="datos" class="solicitud__datos">
        <h2>{{ t('crm.solicitudesComerciales.formulario.relaciones') }}</h2>
        <p v-if="!servicioVinculosDisponible" role="status">{{ t('crm.relaciones.noDisponibles') }}</p>
        <form v-if="puedeVincular" class="solicitud__datos" @submit.prevent="guardarVinculos">
          <EntradaTexto v-for="referencia in referencias" :key="referencia.campo" v-model="borrador[referencia.campo]"
            :etiqueta="t(referencia.clave)" :deshabilitado="guardando" />
          <BotonBase tipo="submit" :etiqueta="t('crm.clasificacion.guardarVinculos')"
            :deshabilitado="guardando || !Object.keys(cambios).length" />
          <p v-if="mensajeVinculo" role="status">{{ t(mensajeVinculo) }}</p>
        </form>
      </section>
      <section v-if="datos" class="solicitud__datos" :aria-label="t('crm.solicitudesComerciales.datosEstructurados')">
        <h2>{{ t('crm.solicitudesComerciales.campos.datosOriginales') }}</h2>
        <pre>{{ JSON.stringify(datos.datosOriginales ?? {}, null, 2) }}</pre>
        <h2>{{ t('crm.solicitudesComerciales.campos.datosEspecializados') }}</h2>
        <pre>{{ JSON.stringify(datos.datosEspecializados ?? {}, null, 2) }}</pre>
      </section>
    </template>
  </PaginaDetalle>
</template>

<style scoped>
.solicitud__demo { align-self: center; padding: var(--erp-espacio-1) var(--erp-espacio-2); border-radius: var(--erp-radio-sm); background: var(--erp-color-superficie-secundaria); font-size: var(--erp-texto-sm); }
.solicitud__datos { display: grid; gap: var(--erp-espacio-2); }
.solicitud__datos h2 { margin: 0; font-size: var(--erp-texto-md); }
.solicitud__datos pre { max-width: 100%; overflow: auto; margin: 0; padding: var(--erp-espacio-3); border-radius: var(--erp-radio-sm); background: var(--erp-color-superficie-secundaria); color: var(--erp-color-texto); white-space: pre-wrap; overflow-wrap: anywhere; }
</style>
