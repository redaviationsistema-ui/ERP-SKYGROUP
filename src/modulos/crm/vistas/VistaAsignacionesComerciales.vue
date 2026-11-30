<script setup>
import { computed, onScopeDispose, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import EstadoSolicitud from '@/compartido/componentes/estados/EstadoSolicitud.vue'
import { useEstadoCrm } from '../composables/useEstadoCrm'
import { useAsignacionesComerciales } from '../composables/useAsignacionesComerciales'
import { servicioTareas } from '../servicios/tareas.servicio'
import { TareaLecturaSchema } from '../contratos/tareas.contratos'

const ruta = useRoute()
const router = useRouter()
const { t } = useI18n({ useScope: 'global' })
const { demostracion, sesion } = useEstadoCrm()
const asignaciones = useAsignacionesComerciales()
const tareas = ref([])
const responsables = ref([])
const tareaId = ref(typeof ruta.query.tarea === 'string' ? ruta.query.tarea : '')
const responsableId = ref('')
const motivo = ref('')
const cargando = ref(false)
const error = ref(null)
const confirmada = ref(false)
let revision = 0
const tareaSeleccionada = computed(() => tareas.value.find(({ id }) => String(id) === String(tareaId.value)) ?? null)
const responsableActual = computed(() => tareaSeleccionada.value?.responsableAsignado ?? null)
const estadoVista = computed(() => cargando.value ? 'cargando' : error.value ? 'error' : 'exitoso')
let controlador
async function cargar() {
  const turno = ++revision
  controlador?.abort()
  controlador = new AbortController()
  tareas.value = []
  responsables.value = []
  responsableId.value = ''
  confirmada.value = false
  error.value = null
  if (!asignaciones.habilitada.value) { error.value = { claveMensaje: 'crm.tareas.asignaciones.noDisponible' }; return }
  cargando.value = true
  try {
    const [coleccion, catalogo] = await Promise.all([
      servicioTareas.listar({ page: 1, per_page: 50 }, { signal: controlador.signal }),
      asignaciones.listarResponsables(),
    ])
    if (turno !== revision || controlador.signal.aborted) return
    tareas.value = coleccion.datos.map((registro) => TareaLecturaSchema.parse(registro))
    responsables.value = catalogo
    if (tareaId.value && !tareas.value.some(({ id }) => String(id) === String(tareaId.value))) tareaId.value = ''
  } catch (causa) {
    if (turno === revision && causa?.name !== 'AbortError') error.value = causa
  } finally { if (turno === revision) cargando.value = false }
}
watch(() => [sesion.contextoEmpresarial.value?.empresaId, sesion.contextoEmpresarial.value?.sucursalId, sesion.usuarioActual.value?.id, demostracion.value], () => { void cargar() }, { immediate: true })
watch(tareaId, () => { responsableId.value = '' })
onScopeDispose(() => { revision += 1; controlador?.abort() })
async function guardarAsignacion() {
  if (!tareaSeleccionada.value || !responsableId.value || asignaciones.ocupada.value || asignaciones.incierta.value) return
  const reasignar = Boolean(responsableActual.value)
  if (!window.confirm(t(reasignar ? 'crm.tareas.asignaciones.confirmarReasignar' : 'crm.tareas.asignaciones.confirmarAsignar', { tarea: tareaSeleccionada.value.titulo }))) return
  try {
    const accion = reasignar ? asignaciones.reasignar : asignaciones.asignar
    const respuesta = await accion(tareaSeleccionada.value.id, { responsableAsignado: responsableId.value, motivo: motivo.value || null })
    if (respuesta?.datos) {
      await cargar()
      tareaId.value = String(respuesta.datos.id)
      confirmada.value = true
    }
  } catch (causa) { error.value = causa }
}
async function reconciliar() {
  if (!tareaId.value) return
  try {
    const respuesta = await servicioTareas.consultar(tareaId.value)
    const validada = TareaLecturaSchema.safeParse(respuesta?.datos)
    if (!validada.success) throw new Error('La consulta no devolvió una tarea válida.')
    const indice = tareas.value.findIndex(({ id }) => String(id) === String(tareaId.value))
    if (indice >= 0) tareas.value[indice] = validada.data
    else tareas.value = [validada.data, ...tareas.value]
    asignaciones.reconciliar()
    error.value = null
  } catch (causa) { error.value = causa }
}
const errorClave = computed(() => error.value?.api?.claveMensaje ?? error.value?.claveMensaje ?? (asignaciones.habilitada.value ? 'crm.tareas.asignaciones.error' : 'crm.tareas.asignaciones.noDisponible'))
</script>

<template>
  <main class="asignaciones-tareas">
    <header><div><h1>{{ t('crm.tareas.asignaciones.titulo') }}</h1><p>{{ t('crm.tareas.asignaciones.descripcion') }}</p></div><BotonBase :etiqueta="t('crm.tareas.volverListado')" variante="secundario" @click="router.push({ name: 'crm-tareas' })" /></header>
    <p v-if="demostracion" role="status" class="crm-demostracion">{{ t('crm.empresas.demostracion') }}</p>
    <p v-if="!asignaciones.habilitada.value" role="status">{{ t('crm.tareas.asignaciones.selectorNoDisponible') }}</p>
    <EstadoSolicitud :estado="estadoVista" :datos="tareas" :error="error">
      <template #default>
        <form class="asignaciones-tareas__formulario" @submit.prevent="guardarAsignacion">
          <label>{{ t('crm.tareas.asignaciones.tarea') }}<select v-model="tareaId" :disabled="!asignaciones.habilitada.value || asignaciones.ocupada.value"><option value="">{{ t('crm.tareas.asignaciones.seleccionarTarea') }}</option><option v-for="tarea in tareas" :key="tarea.id" :value="String(tarea.id)">{{ tarea.titulo }} · {{ t(`crm.tareas.estados.${tarea.estado}`) }}</option></select></label>
          <p v-if="tareaSeleccionada">{{ t('crm.tareas.asignaciones.responsableActual') }}: {{ responsableActual?.nombre ?? t('crm.tareas.asignaciones.sinResponsable') }}</p>
          <label>{{ t('crm.tareas.asignaciones.nuevoResponsable') }}<select v-model="responsableId" :disabled="!asignaciones.habilitada.value || !tareaSeleccionada || asignaciones.ocupada.value"><option value="">{{ t('crm.tareas.asignaciones.seleccionarResponsable') }}</option><option v-for="persona in responsables" :key="persona.id" :value="persona.id" :disabled="persona.id === responsableActual?.id">{{ persona.nombre }}</option></select></label>
          <label>{{ t('crm.tareas.asignaciones.motivo') }}<textarea v-model="motivo" maxlength="1000" :disabled="!tareaSeleccionada || asignaciones.ocupada.value" /></label>
          <BotonBase tipo="submit" :etiqueta="t(responsableActual ? 'crm.tareas.asignaciones.reasignar' : 'crm.tareas.asignaciones.asignar')" :deshabilitado="!tareaSeleccionada || !responsableId || !asignaciones.habilitada.value || asignaciones.ocupada.value || asignaciones.incierta.value" />
          <BotonBase :etiqueta="t('acciones.actualizar')" variante="secundario" :deshabilitado="asignaciones.ocupada.value" @click="cargar" />
          <p v-if="confirmada" role="status">{{ t('crm.tareas.asignaciones.confirmada') }}</p>
          <p v-if="asignaciones.incierta.value" role="alert">{{ t('crm.tareas.resultadoIncierto') }}</p>
        </form>
      </template>
      <template #error><p role="alert">{{ t(errorClave) }}</p></template>
    </EstadoSolicitud>
    <BotonBase v-if="asignaciones.incierta.value" :etiqueta="t('crm.tareas.reconciliar')" variante="secundario" @click="reconciliar" />
  </main>
</template>

<style scoped>
.asignaciones-tareas { display: grid; gap: var(--erp-espacio-4); }
.asignaciones-tareas header { display: flex; justify-content: space-between; align-items: start; gap: var(--erp-espacio-3); flex-wrap: wrap; }
.asignaciones-tareas h1, .asignaciones-tareas p { margin-block: 0; }
.asignaciones-tareas__formulario { display: grid; gap: var(--erp-espacio-3); max-width: 42rem; }
.asignaciones-tareas label { display: grid; gap: var(--erp-espacio-1); }
.asignaciones-tareas select, .asignaciones-tareas textarea { min-height: var(--erp-altura-campo); padding: var(--erp-espacio-2); color: var(--erp-color-texto); background: var(--erp-color-superficie); border: 1px solid var(--erp-color-borde-control); border-radius: var(--erp-radio-md); }
.asignaciones-tareas textarea { min-height: 5rem; }
.crm-demostracion { width: fit-content; padding: .25rem .5rem; border-radius: var(--erp-radio-sm); background: var(--erp-color-superficie-secundaria); }
</style>
