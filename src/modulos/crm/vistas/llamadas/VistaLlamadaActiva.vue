<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import PaginaDetalle from '@/compartido/componentes/crud/PaginaDetalle.vue'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import ControlPermiso from '@/compartido/componentes/seguridad/ControlPermiso.vue'
import { useFormatosRegionales } from '@/compartido/composables/useFormatosRegionales'
import { useRegistroLlamada } from '../../composables/useRegistroLlamada'
import { autorizacionEscrituraDemostracionCrm } from '../../composables/useEstadoCrm'
import { llamadasDetalle } from '../../configuraciones/llamadas-detalle.configuracion'

const ruta = useRoute()
const router = useRouter()
const { t } = useI18n({ useScope: 'global' })
const formatos = useFormatosRegionales()
const registro = useRegistroLlamada()
const llamada = registro.llamada
const ahora = ref(Date.now())
let temporizador = null
const tiempoTranscurrido = computed(() => {
  if (llamada.value?.estado !== 'enCurso' || !llamada.value.fechaHoraInicioReal) return null
  return Math.max(0, Math.floor((ahora.value - Date.parse(llamada.value.fechaHoraInicioReal)) / 1000))
})
const tiempoPresentado = computed(() => tiempoTranscurrido.value == null ? '—' : [Math.floor(tiempoTranscurrido.value / 3600), Math.floor((tiempoTranscurrido.value % 3600) / 60), tiempoTranscurrido.value % 60].map((parte) => String(parte).padStart(2, '0')).join(':'))
const inicioPresentado = computed(() => llamada.value?.fechaHoraInicioReal ? formatos.formatearFechaHora(llamada.value.fechaHoraInicioReal) : '—')
const error = computed(() => registro.errorOperacion.value?.api?.claveMensaje ?? '')
watch(() => llamada.value?.estado, (estado) => {
  if (estado === 'enCurso' && temporizador === null) temporizador = setInterval(() => { ahora.value = Date.now() }, 1000)
  else if (estado !== 'enCurso' && temporizador !== null) { clearInterval(temporizador); temporizador = null }
}, { immediate: true })
async function finalizar() { if (await registro.finalizar(ruta.params.id)) void router.push({ name: 'crm-llamada-detalle', params: { id: ruta.params.id } }) }
async function cancelar() { if (await registro.cancelar(ruta.params.id)) void router.push({ name: 'crm-llamada-detalle', params: { id: ruta.params.id } }) }
watch(() => ruta.params.id, (id) => { void registro.cargar(id) }, { immediate: true })
onBeforeUnmount(() => { if (temporizador !== null) clearInterval(temporizador) })
</script>

<template>
  <PaginaDetalle clave-titulo="crm.llamadas.registro.titulo" :referencia="ruta.params.id" :consulta="registro.consulta" :configuracion="llamadasDetalle" :mostrar-regreso="false" :mostrar-recargar="false">
    <template #resumen>
      <section v-if="llamada" class="registro-activo" aria-live="polite">
        <h2>{{ llamada.asunto }}</h2>
        <p><strong>{{ t('crm.llamadas.inicioConfirmado') }}:</strong> {{ inicioPresentado }}</p>
        <p class="registro-activo__tiempo"><strong>{{ t('crm.llamadas.tiempoTranscurrido') }}:</strong> <output data-testid="tiempo-transcurrido">{{ tiempoPresentado }}</output></p>
        <p v-if="llamada.empresa"><strong>{{ t('crm.llamadas.campos.empresa') }}:</strong> {{ typeof llamada.empresa === 'object' ? llamada.empresa.nombre ?? llamada.empresa.id : llamada.empresa }}</p>
        <p v-if="llamada.contacto"><strong>{{ t('crm.llamadas.campos.contacto') }}:</strong> {{ typeof llamada.contacto === 'object' ? llamada.contacto.nombre ?? llamada.contacto.id : llamada.contacto }}</p>
        <p v-if="llamada.observaciones"><strong>{{ t('crm.llamadas.campos.observaciones') }}:</strong> {{ llamada.observaciones }}</p>
      </section>
    </template>
    <template #acciones>
      <BotonBase :etiqueta="t('crm.llamadas.volverDetalle')" variante="secundario" apariencia="contorno" @click="router.push({ name: 'crm-llamada-detalle', params: { id: ruta.params.id } })" />
      <ControlPermiso v-if="llamada?.estado === 'enCurso' && registro.puedeEscribir.value" v-bind="autorizacionEscrituraDemostracionCrm">
        <template #default><BotonBase :etiqueta="t('crm.llamadas.finalizar')" :cargando="registro.operacion.value === 'finalizar'" :deshabilitado="Boolean(registro.operacion.value) || registro.operacionIncierta.value" @click="finalizar" /><BotonBase :etiqueta="t('crm.llamadas.cancelar')" variante="secundario" apariencia="contorno" :deshabilitado="Boolean(registro.operacion.value) || registro.operacionIncierta.value" @click="cancelar" /></template>
      </ControlPermiso>
      <BotonBase v-if="registro.operacionIncierta.value" :etiqueta="t('crm.llamadas.reconciliar')" variante="secundario" @click="registro.reconciliar()" />
    </template>
    <template #contenido-adicional><p v-if="registro.puedeEscribir.value" class="aviso-demostracion" role="status">{{ t('crm.empresas.demostracion') }}</p><p v-if="error" role="alert">{{ t(error) }}</p><p v-if="llamada && llamada.estado !== 'enCurso'" role="status">{{ t('crm.llamadas.registroNoActivo') }}</p></template>
    <template #campo-responsableComercial="{ registro: actual }">{{ actual.ejecutivoHistorico?.nombre ?? actual.responsableComercial?.nombre ?? actual.responsableComercial ?? '—' }}</template>
    <template #campo-direccion="{ registro: llamadaActual }">{{ t(`crm.llamadas.direcciones.${llamadaActual.direccion}`) }}</template>
    <template #campo-estado="{ registro: llamadaActual }">{{ t(`crm.llamadas.estados.${llamadaActual.estado}`) }}</template>
    <template #campo-resultado="{ registro: llamadaActual }">{{ llamadaActual.resultado ? t(`crm.llamadas.resultados.${llamadaActual.resultado}`) : '—' }}</template>
    <template #campo-fechaHoraProgramada="{ registro: llamadaActual }">{{ llamadaActual.fechaHoraProgramada ? formatos.formatearFechaHora(llamadaActual.fechaHoraProgramada) : '—' }}</template>
    <template #campo-fechaHoraInicioReal="{ registro: llamadaActual }">{{ llamadaActual.fechaHoraInicioReal ? formatos.formatearFechaHora(llamadaActual.fechaHoraInicioReal) : '—' }}</template>
    <template #campo-fechaHoraFinReal="{ registro: llamadaActual }">{{ llamadaActual.fechaHoraFinReal ? formatos.formatearFechaHora(llamadaActual.fechaHoraFinReal) : '—' }}</template>
    <template #campo-duracionConfirmadaSegundos="{ registro: llamadaActual }">{{ llamadaActual.duracionConfirmadaSegundos ?? '—' }}</template>
  </PaginaDetalle>
</template>

<style scoped>
.registro-activo { margin-block: var(--erp-espacio-4); padding: var(--erp-espacio-4); border: 1px solid var(--erp-color-borde); border-radius: var(--erp-radio-md); background: var(--erp-color-superficie-secundaria); }
.registro-activo h2 { margin-block-start: 0; }
.registro-activo__tiempo output { font-variant-numeric: tabular-nums; font-size: var(--erp-texto-xl); }
.aviso-demostracion { width: fit-content; padding: .25rem .5rem; border-radius: var(--erp-radio-sm); background: var(--erp-color-superficie-secundaria); }
</style>
