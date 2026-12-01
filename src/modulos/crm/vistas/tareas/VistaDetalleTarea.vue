<script setup>
import { puedeGestionarCompromiso } from '../../servicios/contexto-compromiso-cotizacion'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import PaginaDetalle from '@/compartido/componentes/crud/PaginaDetalle.vue'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import ControlPermiso from '@/compartido/componentes/seguridad/ControlPermiso.vue'
import { useRegistro } from '@/compartido/composables/useRegistro'
import { useFormatosRegionales } from '@/compartido/composables/useFormatosRegionales'
import { useEstadoCrm, autorizacionEscrituraDemostracionCrm } from '../../composables/useEstadoCrm'
import { servicioTareas } from '../../servicios/tareas.servicio'
import { tareasDetalle } from '../../configuraciones/tareas-detalle.configuracion'
import { ResultadoTareaRegistroSchema, TareaLecturaSchema, ReprogramacionTareaSchema } from '../../contratos/tareas.contratos'
import { tareaVencida } from '../../configuraciones/tareas.configuracion'
import EntradaFechaHoraCrm from '../../componentes/EntradaFechaHoraCrm.vue'

const ruta = useRoute()
const router = useRouter()
const { t } = useI18n({ useScope: 'global' })
const formatos = useFormatosRegionales()
const { demostracion, sesion } = useEstadoCrm()
const consulta = useRegistro(servicioTareas)
const registro = computed(() => consulta.registro.value)
const errorOperacion = ref(null)
const incierta = ref(false)
const operacion = ref('')
const salidaFinal = ref('completada')
const venceEn = ref(null)
const revision = ref(0)
const vencida = computed(() => Boolean(registro.value && tareaVencida(registro.value)))
const puedeEditar = computed(() => demostracion.value && (!registro.value?.cotizacion || puedeGestionarCompromiso('tareas')))
const estado = computed(() => registro.value?.estado)
const errorCarga = computed(() => !demostracion.value && !servicioTareas.disponible ? { tipo: 'disponibilidad', claveMensaje: 'crm.tareas.noDisponible' } : undefined)
function cargar(id = ruta.params.id) { revision.value += 1; return consulta.consultar(id).catch(() => undefined) }
watch(() => [ruta.params.id, sesion.contextoEmpresarial.value?.empresaId, sesion.contextoEmpresarial.value?.sucursalId, sesion.usuarioActual.value?.id], ([id]) => { errorOperacion.value = null; incierta.value = false; void cargar(id) }, { immediate: true })
function fecha(valor) { return valor ? formatos.formatearFechaHora(valor) : '—' }
function referencia(valor) { return valor && typeof valor === 'object' ? valor.nombre ?? valor.id : valor ?? '—' }
function editar() { void router.push({ name: 'crm-tarea-editar', params: { id: ruta.params.id } }) }
async function ejecutar(nombre, datos) {
  if (!puedeEditar.value || !registro.value || operacion.value || incierta.value) return
  if (nombre === 'completar' && !ResultadoTareaRegistroSchema.safeParse(datos).success) return
  if (nombre === 'reprogramar' && !ReprogramacionTareaSchema.safeParse(datos).success) return
  const revisionAntes = revision.value
  const contextoAntes = sesion.contextoEmpresarial.value
  const usuarioAntes = sesion.usuarioActual.value?.id
  operacion.value = nombre
  errorOperacion.value = null
  try {
    const respuesta = await servicioTareas[nombre](ruta.params.id, datos)
    if (revisionAntes !== revision.value || contextoAntes !== sesion.contextoEmpresarial.value || usuarioAntes !== sesion.usuarioActual.value?.id) return
    if (!respuesta?.confirmado || !TareaLecturaSchema.safeParse(respuesta?.datos).success) { incierta.value = true; return }
    venceEn.value = null
    await cargar()
  } catch (causa) {
    if (revisionAntes !== revision.value || contextoAntes !== sesion.contextoEmpresarial.value) return
    if (causa?.api?.tipo === 'incierto' || causa?.api?.resultadoIncierto) incierta.value = true
    else errorOperacion.value = causa?.api?.claveMensaje ?? 'errores.api.inesperado'
  } finally { operacion.value = '' }
}
async function reconciliar() {
  if (operacion.value) return
  const respuesta = await consulta.consultar(ruta.params.id)
  if (TareaLecturaSchema.safeParse(respuesta?.datos).success) incierta.value = false
}
async function asignacionContextual() {
  void router.push({ name: 'crm-tareas-asignaciones', query: { tarea: String(ruta.params.id) } })
}
const camposReferencia = ['empresa', 'cliente', 'contacto', 'prospecto', 'oportunidad', 'llamada', 'seguimiento', 'actividad']
</script>

<template>
  <PaginaDetalle clave-titulo="crm.tareas.detalle.titulo" :referencia="ruta.params.id" :consulta="consulta" :configuracion="tareasDetalle" :error-carga="errorCarga" :mostrar-regreso="false" @reintentar-carga="cargar()">
    <template #acciones>
      <BotonBase :etiqueta="t('crm.tareas.volverListado')" variante="secundario" @click="router.push({ name: 'crm-tareas' })" />
      <ControlPermiso v-if="puedeEditar" v-bind="autorizacionEscrituraDemostracionCrm"><template #default><BotonBase :etiqueta="t('crm.tareas.editar.accion')" variante="secundario" @click="editar" /><BotonBase :etiqueta="t('crm.tareas.asignaciones.accion')" variante="secundario" @click="asignacionContextual" /></template></ControlPermiso>
      <template v-if="puedeEditar && ['pendiente', 'enProceso'].includes(estado)">
        <ControlPermiso v-bind="autorizacionEscrituraDemostracionCrm"><template #default>
          <BotonBase v-if="estado === 'pendiente'" :etiqueta="t('crm.tareas.iniciar')" :deshabilitado="Boolean(operacion) || incierta" @click="ejecutar('iniciar')" />
          <label>{{ t('crm.tareas.campos.resultado') }}<select v-model="salidaFinal"><option v-for="id in ['completada', 'sinRespuesta', 'requiereSeguimiento', 'noProcede', 'otro']" :key="id" :value="id">{{ t(`crm.tareas.resultados.${id}`) }}</option></select></label>
          <BotonBase :etiqueta="t('crm.tareas.completar')" :deshabilitado="Boolean(operacion) || incierta" @click="ejecutar('completar', { resultado: salidaFinal })" />
          <BotonBase :etiqueta="t('crm.tareas.cancelar')" variante="secundario" :deshabilitado="Boolean(operacion) || incierta" @click="ejecutar('cancelar')" />
        </template></ControlPermiso>
        <label class="campo-fecha">{{ t('crm.tareas.campos.venceEn') }}<EntradaFechaHoraCrm id="vence-tarea" v-model="venceEn" :zona-horaria="formatos.zonaHorariaActiva.value" /></label>
        <ControlPermiso v-bind="autorizacionEscrituraDemostracionCrm"><template #default><BotonBase :etiqueta="t('crm.tareas.reprogramar')" variante="secundario" :deshabilitado="!venceEn || Boolean(operacion) || incierta" @click="ejecutar('reprogramar', { venceEn })" /></template></ControlPermiso>
      </template>
      <ControlPermiso v-if="puedeEditar && estado === 'completada'" v-bind="autorizacionEscrituraDemostracionCrm"><template #default><BotonBase :etiqueta="t('crm.tareas.reabrir')" variante="secundario" :deshabilitado="Boolean(operacion) || incierta" @click="ejecutar('reabrir')" /></template></ControlPermiso>
      <BotonBase v-if="incierta" :etiqueta="t('crm.tareas.reconciliar')" variante="secundario" :deshabilitado="Boolean(operacion)" @click="reconciliar" />
    </template>
    <template #contenido-adicional>
      <p v-if="registro?.cotizacion">
        <RouterLink :to="{ name: 'crm-cotizacion-tareas', params: { id: registro.cotizacion.id } }">
          {{ registro.cotizacion.folio ?? registro.cotizacion.id }}
        </RouterLink>
        · {{ registro.autorRegistro?.nombre ?? '—' }}
        · {{ registro.ejecutivoCotizacionHistorico?.nombre ?? '—' }}
      </p>
      <p v-if="demostracion" class="crm-demostracion" role="status">{{ t('crm.empresas.demostracion') }}</p>
      <p v-if="vencida" role="status" class="tarea-vencida">{{ t('crm.tareas.vencida') }}</p>
      <p v-if="errorOperacion" role="alert">{{ t(errorOperacion) }}</p>
      <p v-if="incierta" role="alert">{{ t('crm.tareas.resultadoIncierto') }}</p>
    </template>
    <template #campo-tipo="{ registro: actual }">{{ t(`crm.tareas.tipos.${actual.tipo}`) }}</template>
    <template #campo-prioridad="{ registro: actual }">{{ t(`crm.tareas.prioridades.${actual.prioridad}`) }}</template>
    <template #campo-estado="{ registro: actual }">{{ t(`crm.tareas.estados.${actual.estado}`) }}</template>
    <template #campo-resultado="{ registro: actual }">{{ actual.resultado ? t(`crm.tareas.resultados.${actual.resultado}`) : '—' }}</template>
    <template v-for="campo in camposReferencia" #[`campo-${campo}`]="{ registro: actual }">{{ referencia(actual[campo]) }}</template>
    <template #campo-responsableAsignado="{ registro: actual }">{{ referencia(actual.responsableAsignado) }}</template>
    <template #campo-usuarioCreador="{ registro: actual }">{{ referencia(actual.usuarioCreador) }}</template>
    <template #campo-inicioPrevisto="{ registro: actual }">{{ fecha(actual.inicioPrevisto) }}</template>
    <template #campo-venceEn="{ registro: actual }">{{ fecha(actual.venceEn) }}</template>
    <template #campo-finalizadaEn="{ registro: actual }">{{ fecha(actual.finalizadaEn) }}</template>
  </PaginaDetalle>
</template>

<style scoped>
.crm-demostracion { width: fit-content; padding: .25rem .5rem; border-radius: var(--erp-radio-sm); background: var(--erp-color-superficie-secundaria); }
.tarea-vencida { color: var(--erp-color-advertencia); }
.campo-fecha { display: grid; gap: var(--erp-espacio-1); }
</style>
