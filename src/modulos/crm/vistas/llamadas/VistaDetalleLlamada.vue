<script setup>
import { puedeGestionarCompromiso } from '../../servicios/contexto-compromiso-cotizacion'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import PaginaDetalle from '@/compartido/componentes/crud/PaginaDetalle.vue'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import AreaTexto from '@/compartido/componentes/formularios/AreaTexto.vue'
import ControlPermiso from '@/compartido/componentes/seguridad/ControlPermiso.vue'
import { useFormatosRegionales } from '@/compartido/composables/useFormatosRegionales'
import { useRegistroLlamada } from '../../composables/useRegistroLlamada'
import { autorizacionEscrituraDemostracionCrm } from '../../composables/useEstadoCrm'
import { resultadosLlamadaDemostracion } from '../../configuraciones/llamadas.configuracion'
import { llamadasDetalle } from '../../configuraciones/llamadas-detalle.configuracion'

const ruta = useRoute()
const router = useRouter()
const { t } = useI18n({ useScope: 'global' })
const formatos = useFormatosRegionales()
const registro = useRegistroLlamada()
const resultadoElegido = ref('')
const observaciones = ref('')
watch(() => registro.llamada.value, (actual) => {
  resultadoElegido.value = actual?.resultado ?? ''
  observaciones.value = actual?.observaciones ?? ''
})
const llamada = registro.llamada
const estado = computed(() => llamada.value?.estado)
const error = computed(() => registro.errorOperacion.value?.api?.claveMensaje ?? registro.errorConsulta.value?.claveMensaje ?? '')
function volver() {
  const id = llamada.value?.cotizacion?.id
  void router.push(id == null ? { name: 'crm-llamadas' } : { name: 'crm-cotizacion-llamadas', params: { id } })
}
function irAlRegistro() { void router.push({ name: 'crm-llamada-registro', params: { id: ruta.params.id } }) }
function crearTarea() {
  const actual = llamada.value
  const query = actual?.cotizacion ? { llamada: String(ruta.params.id), cotizacion: actual.cotizacion.id } : { llamada: String(ruta.params.id) }
  for (const campo of ['empresa', 'cliente', 'contacto', 'prospecto', 'oportunidad']) {
    const referencia = actual?.[campo]
    if (referencia != null) query[campo] = String(typeof referencia === 'object' ? referencia.id : referencia)
  }
  void router.push({ name: 'crm-tarea-crear', query })
}
function fechaHora(valor) { return valor ? formatos.formatearFechaHora(valor) : '—' }
function duracion(valor) { return valor == null ? '—' : [Math.floor(valor / 3600), Math.floor((valor % 3600) / 60), valor % 60].map((parte) => String(parte).padStart(2, '0')).join(':') }
function referencia(valor) { return valor && typeof valor === 'object' ? valor.nombre ?? String(valor.id) : valor ?? '—' }
async function registrarResultado() {
  if (!resultadoElegido.value) return
  await registro.registrarResultado(ruta.params.id, { resultado: resultadoElegido.value, ...(llamada.value?.cotizacion ? { observaciones: observaciones.value } : {}) })
}
watch(() => ruta.params.id, (id) => { void registro.cargar(id) }, { immediate: true })
</script>

<template>
  <PaginaDetalle clave-titulo="crm.llamadas.detalle.titulo" :referencia="ruta.params.id" :consulta="registro.consulta" :configuracion="llamadasDetalle" :mostrar-regreso="false" @reintentar-carga="registro.cargar(ruta.params.id)">
    <template #acciones>
      <BotonBase :etiqueta="t(llamada?.cotizacion ? 'crm.llamadas.cotizacion.volver' : 'crm.llamadas.volverListado')" variante="secundario" apariencia="contorno" @click="volver" />
      <ControlPermiso v-if="llamada && registro.puedeEscribir.value && (!llamada.cotizacion || puedeGestionarCompromiso('seguimientos'))" v-bind="autorizacionEscrituraDemostracionCrm"><template #default><BotonBase :etiqueta="t('crm.llamadas.crearSeguimiento')" variante="secundario" @click="router.push({ name: 'crm-seguimiento-crear', query: { llamada: ruta.params.id, ...(llamada.cotizacion ? { cotizacion: llamada.cotizacion.id } : {}) } })" /></template></ControlPermiso>
      <ControlPermiso v-if="llamada && registro.puedeEscribir.value && (!llamada.cotizacion || puedeGestionarCompromiso('tareas'))" v-bind="autorizacionEscrituraDemostracionCrm"><template #default><BotonBase :etiqueta="t('crm.tareas.crearDesdeRecurso')" variante="secundario" @click="crearTarea" /></template></ControlPermiso>
      <BotonBase v-if="llamada?.cotizacion && registro.puedeEscribir.value && estado === 'programada'" :etiqueta="t('acciones.editar')"
        variante="secundario" @click="router.push({ name: 'crm-llamada-editar', params: { id: ruta.params.id } })" />
      <ControlPermiso v-if="registro.puedeEscribir.value && estado === 'programada'" v-bind="autorizacionEscrituraDemostracionCrm"><template #default><BotonBase :etiqueta="t('crm.llamadas.iniciar')" :deshabilitado="Boolean(registro.operacion.value) || registro.operacionIncierta.value" @click="registro.iniciar(ruta.params.id)" /></template></ControlPermiso>
      <BotonBase v-if="registro.puedeEscribir.value && estado === 'enCurso'" :etiqueta="t('crm.llamadas.continuarRegistro')" variante="secundario" @click="irAlRegistro" />
      <ControlPermiso v-if="registro.puedeEscribir.value && ['programada', 'enCurso'].includes(estado)" v-bind="autorizacionEscrituraDemostracionCrm"><template #default><BotonBase :etiqueta="t('crm.llamadas.cancelar')" variante="secundario" apariencia="contorno" :deshabilitado="Boolean(registro.operacion.value) || registro.operacionIncierta.value" @click="registro.cancelar(ruta.params.id)" /></template></ControlPermiso>
      <ControlPermiso v-if="registro.puedeEscribir.value && estado === 'completada'" v-bind="autorizacionEscrituraDemostracionCrm">
        <template #default><label class="resultado-llamada">{{ t('crm.llamadas.campos.resultado') }}<select v-model="resultadoElegido"><option value="">{{ t('crm.llamadas.seleccionarResultado') }}</option><option v-for="resultado in resultadosLlamadaDemostracion" :key="resultado.id" :value="resultado.id">{{ t(resultado.clave) }}</option></select></label><AreaTexto v-if="llamada?.cotizacion" v-model="observaciones" :etiqueta="t('crm.llamadas.campos.observaciones')"
          :longitud-maxima="5000" :deshabilitado="Boolean(registro.operacion.value)" /><BotonBase :etiqueta="t('crm.llamadas.registrarResultado')" variante="secundario" :deshabilitado="!resultadoElegido || Boolean(registro.operacion.value) || registro.operacionIncierta.value" @click="registrarResultado" /></template>
      </ControlPermiso>
      <BotonBase v-if="registro.operacionIncierta.value" :etiqueta="t('crm.llamadas.reconciliar')" variante="secundario" @click="registro.reconciliar()" />
    </template>
    <template #contenido-adicional><p v-if="registro.puedeEscribir.value" class="aviso-demostracion" role="status">{{ t('crm.empresas.demostracion') }}</p><p v-if="error" role="alert">{{ t(error) }}</p></template>
    <template #[`campo-cotizacion.folio`]="{ registro: actual }">
      <RouterLink v-if="actual.cotizacion" :to="{ name: 'crm-cotizacion-llamadas', params: { id: actual.cotizacion.id } }">
        {{ actual.cotizacion.folio ?? actual.cotizacion.id }}
      </RouterLink>
      <span v-else>—</span>
    </template>
    <template #[`campo-cotizacion.lineaNegocio`]="{ valor }">{{ referencia(valor) }}</template>
    <template #campo-direccion="{ registro: llamadaActual }">{{ t(`crm.llamadas.direcciones.${llamadaActual.direccion}`) }}</template>
    <template #campo-fechaHoraProgramada="{ registro: llamadaActual }">{{ fechaHora(llamadaActual.fechaHoraProgramada) }}</template>
    <template #campo-fechaHoraInicioReal="{ registro: llamadaActual }">{{ fechaHora(llamadaActual.fechaHoraInicioReal) }}</template>
    <template #campo-fechaHoraFinReal="{ registro: llamadaActual }">{{ fechaHora(llamadaActual.fechaHoraFinReal) }}</template>
    <template #campo-duracionConfirmadaSegundos="{ registro: llamadaActual }">{{ duracion(llamadaActual.duracionConfirmadaSegundos) }}</template>
    <template #campo-estado="{ registro: llamadaActual }">{{ t(`crm.llamadas.estados.${llamadaActual.estado}`) }}</template>
    <template #campo-resultado="{ registro: llamadaActual }">{{ llamadaActual.resultado ? t(`crm.llamadas.resultados.${llamadaActual.resultado}`) : '—' }}</template>
    <template #campo-empresa="{ registro: llamadaActual }">{{ referencia(llamadaActual.empresa) }}</template>
    <template #campo-cliente="{ registro: llamadaActual }">{{ referencia(llamadaActual.cliente) }}</template>
    <template #campo-contacto="{ registro: llamadaActual }">{{ referencia(llamadaActual.contacto) }}</template>
    <template #campo-prospecto="{ registro: llamadaActual }">{{ referencia(llamadaActual.prospecto) }}</template>
    <template #campo-oportunidad="{ registro: llamadaActual }">{{ referencia(llamadaActual.oportunidad) }}</template>
    <template #campo-responsableComercial="{ registro: llamadaActual }">{{ llamadaActual.ejecutivoHistorico?.nombre ?? referencia(llamadaActual.responsableComercial) }}</template>
  </PaginaDetalle>
</template>

<style scoped>
.aviso-demostracion { width: fit-content; padding: .25rem .5rem; border-radius: var(--erp-radio-sm); background: var(--erp-color-superficie-secundaria); }
.resultado-llamada { display: grid; gap: var(--erp-espacio-1); }
.resultado-llamada select { min-height: var(--erp-altura-campo); color: var(--erp-color-texto); background: var(--erp-color-superficie); border: 1px solid var(--erp-color-borde-control); border-radius: var(--erp-radio-md); padding-inline: var(--erp-espacio-2); }
</style>
