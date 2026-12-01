<script setup>
import { puedeGestionarCompromiso } from '../servicios/contexto-compromiso-cotizacion'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import PaginaDetalle from '@/compartido/componentes/crud/PaginaDetalle.vue'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import ControlPermiso from '@/compartido/componentes/seguridad/ControlPermiso.vue'
import { useRegistro } from '@/compartido/composables/useRegistro'
import { useFormatosRegionales } from '@/compartido/composables/useFormatosRegionales'
import { useEstadoCrm, autorizacionEscrituraDemostracionCrm } from '../composables/useEstadoCrm'
import { servicioSeguimientos, servicioActividades } from '../servicios'
import { seguimientosDetalle } from '../configuraciones/seguimientos-detalle.configuracion'
import { actividadesDetalle } from '../configuraciones/actividades-detalle.configuracion'
import { resultadosSeguimiento } from '../configuraciones/seguimientos.configuracion'
import { seguimientoVencido } from '../configuraciones/seguimientos.configuracion'
import { SeguimientoLecturaSchema, ReprogramacionSeguimientoSchema, ResultadoSeguimientoRegistroSchema } from '../contratos/seguimientos.contratos'
import EntradaFechaHoraCrm from '../componentes/EntradaFechaHoraCrm.vue'

const propiedades = defineProps({ recurso: { type: String, required: true } })
const ruta = useRoute()
const router = useRouter()
const { t } = useI18n({ useScope: 'global' })
const formatos = useFormatosRegionales()
const { demostracion, sesion } = useEstadoCrm()
const esSeguimiento = computed(() => propiedades.recurso === 'seguimientos')
const prefijo = computed(() => esSeguimiento.value ? 'crm.seguimientos' : 'crm.actividades')
const consulta = useRegistro(esSeguimiento.value ? servicioSeguimientos : servicioActividades)
const registro = computed(() => consulta.registro.value)
const puedeEditar = computed(() => demostracion.value && (!registro.value?.cotizacion || puedeGestionarCompromiso(propiedades.recurso)))
const estado = computed(() => registro.value?.estado)
const configuracion = computed(() => esSeguimiento.value ? seguimientosDetalle : actividadesDetalle)
const operacion = ref('')
const errorOperacion = ref('')
const incierta = ref(false)
const resultadoElegido = ref('')
const observacionesResultado = ref('')
const fechaReprogramada = ref(null)
const cargando = computed(() => Boolean(operacion.value))
const tardo = computed(() => esSeguimiento.value && registro.value ? seguimientoVencido(registro.value) : false)
function presentarReferencia(valor) { return valor && typeof valor === 'object' ? valor.nombre ?? valor.id : valor ?? '—' }
function presentarFecha(valor) { return valor ? formatos.formatearFechaHora(valor) : '—' }
watch([() => ruta.params.id, () => sesion.contextoEmpresarial.value], ([id]) => { void consulta.consultar(id).catch(() => {}) }, { immediate: true })
async function ejecutar(nombre, datos) {
  if (!puedeEditar.value || !registro.value || cargando.value || incierta.value) return
  if (nombre === 'reprogramar' && !ReprogramacionSeguimientoSchema.safeParse(datos).success) return
  if (nombre === 'registrarResultado' && !ResultadoSeguimientoRegistroSchema.safeParse(datos).success) return
  const id = ruta.params.id
  const ambito = sesion.contextoEmpresarial.value
  const vigente = () => ruta.params.id === id && sesion.contextoEmpresarial.value === ambito
  operacion.value = nombre
  errorOperacion.value = ''
  try {
    const respuesta = await servicioSeguimientos[nombre](id, datos)
    if (!vigente()) return
    const validada = SeguimientoLecturaSchema.safeParse(respuesta?.datos)
    if (!respuesta?.confirmado || !validada.success) { incierta.value = true; return }
    fechaReprogramada.value = null
    resultadoElegido.value = ''
    await consulta.consultar(id).catch(() => {})
  } catch (error) {
    if (!vigente()) return
    if (error?.api?.tipo === 'incierto' || error?.api?.resultadoIncierto) incierta.value = true
    else errorOperacion.value = error?.api?.claveMensaje ?? 'errores.api.inesperado'
    await consulta.consultar(id).catch(() => {})
  } finally { operacion.value = '' }
}
async function reconciliar() { incierta.value = false; await consulta.consultar(ruta.params.id) }
function editar() { void router.push({ name: esSeguimiento.value ? 'crm-seguimiento-editar' : 'crm-actividad-editar', params: { id: ruta.params.id } }) }
</script>

<template>
  <PaginaDetalle :clave-titulo="`${prefijo}.detalle.titulo`" :referencia="ruta.params.id" :consulta="consulta" :configuracion="configuracion" :mostrar-regreso="false" @reintentar-carga="consulta.consultar(ruta.params.id)">
    <template #acciones>
      <BotonBase :etiqueta="t(`${prefijo}.volverListado`)" variante="secundario" apariencia="contorno" @click="router.push({ name: esSeguimiento ? 'crm-seguimientos' : 'crm-actividades' })" />
      <ControlPermiso v-if="puedeEditar" v-bind="autorizacionEscrituraDemostracionCrm"><template #default><BotonBase :etiqueta="t(`${prefijo}.editar.accion`)" variante="secundario" @click="editar" /></template></ControlPermiso>
      <ControlPermiso v-if="puedeEditar" v-bind="autorizacionEscrituraDemostracionCrm"><template #default><BotonBase :etiqueta="t('crm.tareas.crearDesdeRecurso')" variante="secundario" @click="router.push({ name: 'crm-tarea-crear', query: { [esSeguimiento ? 'seguimiento' : 'actividad']: String(ruta.params.id), ...(registro?.empresa ? { empresa: String(presentarReferencia(registro.empresa) === '—' ? '' : registro.empresa.id ?? registro.empresa) } : {}), ...(registro?.cliente ? { cliente: String(registro.cliente.id ?? registro.cliente) } : {}), ...(registro?.prospecto ? { prospecto: String(registro.prospecto.id ?? registro.prospecto) } : {}), ...(registro?.oportunidad ? { oportunidad: String(registro.oportunidad.id ?? registro.oportunidad) } : {}) } })" /></template></ControlPermiso>
      <template v-if="esSeguimiento && puedeEditar && ['pendiente', 'programado', 'enCurso'].includes(estado)">
        <ControlPermiso v-bind="autorizacionEscrituraDemostracionCrm"><template #default><BotonBase :etiqueta="t('crm.seguimientos.completar')" :deshabilitado="cargando || incierta" @click="ejecutar('completar')" /><BotonBase :etiqueta="t('crm.seguimientos.cancelar')" variante="secundario" :deshabilitado="cargando || incierta" @click="ejecutar('cancelar')" /></template></ControlPermiso>
        <label class="reprogramar-seguimiento">{{ t('crm.seguimientos.campos.fechaHoraProgramada') }}<EntradaFechaHoraCrm id="fecha-reprogramada" v-model="fechaReprogramada" :zona-horaria="formatos.zonaHorariaActiva.value" /></label>
        <ControlPermiso v-bind="autorizacionEscrituraDemostracionCrm"><template #default><BotonBase :etiqueta="t('crm.seguimientos.reprogramar')" variante="secundario" :deshabilitado="!fechaReprogramada || cargando || incierta" @click="ejecutar('reprogramar', { fechaHoraProgramada: fechaReprogramada })" /></template></ControlPermiso>
      </template>
      <template v-if="esSeguimiento && puedeEditar && estado === 'completado'"><label>{{ t('crm.seguimientos.campos.resultado') }}<select v-model="resultadoElegido"><option value="">{{ t('crm.seguimientos.seleccionarResultado') }}</option><option v-for="item in resultadosSeguimiento" :key="item.id" :value="item.id">{{ t(item.clave) }}</option></select></label><label v-if="registro?.cotizacion">{{ t('crm.seguimientos.campos.observaciones') }}
        <textarea v-model="observacionesResultado" maxlength="5000"></textarea></label><ControlPermiso v-bind="autorizacionEscrituraDemostracionCrm"><template #default><BotonBase :etiqueta="t('crm.seguimientos.registrarResultado')" :deshabilitado="!resultadoElegido || cargando || incierta" @click="ejecutar('registrarResultado', { resultado: resultadoElegido, ...(registro?.cotizacion ? { observaciones: observacionesResultado } : {}) })" /></template></ControlPermiso></template>
      <BotonBase v-if="incierta" :etiqueta="t('crm.seguimientos.reconciliar')" variante="secundario" @click="reconciliar" />
    </template>
    <template #contenido-adicional>
      <p v-if="registro?.cotizacion">
        <RouterLink v-if="propiedades.recurso !== 'actividades'" :to="{ name: `crm-cotizacion-${propiedades.recurso}`, params: { id: registro.cotizacion.id } }">
          {{ registro.cotizacion.folio ?? registro.cotizacion.id }}
        </RouterLink>
        <span v-else>{{ registro.cotizacion.folio ?? registro.cotizacion.id }}</span>
        · {{ registro.autorRegistro?.nombre ?? '—' }}
        · {{ registro.ejecutivoCotizacionHistorico?.nombre ?? '—' }}
      </p><p v-if="demostracion" class="crm-demostracion" role="status">{{ t('crm.empresas.demostracion') }}</p><p v-if="errorOperacion" role="alert">{{ t(errorOperacion) }}</p><p v-if="incierta" role="alert">{{ t('crm.seguimientos.resultadoIncierto') }}</p><p v-if="esSeguimiento && registro && tardo" role="status">{{ t('crm.seguimientos.vencido') }}</p></template>
    <template #campo-tipo="{ registro: actual }">{{ t(`${prefijo}.tipos.${actual.tipo}`) }}</template>
    <template #campo-estado="{ registro: actual }">{{ t(`${prefijo}.estados.${actual.estado}`) }}</template>
    <template #campo-prioridad="{ registro: actual }">{{ t(`crm.seguimientos.prioridades.${actual.prioridad}`) }}</template>
    <template #campo-resultado="{ registro: actual }">{{ actual.resultado ? t(`${prefijo}.resultados.${actual.resultado}`) : '—' }}</template>
    <template #campo-fechaHoraProgramada="{ registro: actual }">{{ presentarFecha(actual.fechaHoraProgramada) }}</template>
    <template #campo-fechaHoraFinalizacion="{ registro: actual }">{{ presentarFecha(actual.fechaHoraFinalizacion) }}</template>
    <template #campo-fechaHora="{ registro: actual }">{{ presentarFecha(actual.fechaHora) }}</template>
    <template #campo-proximoSeguimiento="{ registro: actual }">{{ presentarFecha(actual.proximoSeguimiento) }}</template>
    <template #campo-empresa="{ registro: actual }">{{ presentarReferencia(actual.empresa) }}</template>
    <template #campo-cliente="{ registro: actual }">{{ presentarReferencia(actual.cliente) }}</template>
    <template #campo-contacto="{ registro: actual }">{{ presentarReferencia(actual.contacto) }}</template>
    <template #campo-prospecto="{ registro: actual }">{{ presentarReferencia(actual.prospecto) }}</template>
    <template #campo-oportunidad="{ registro: actual }">{{ presentarReferencia(actual.oportunidad) }}</template>
    <template #campo-llamada="{ registro: actual }">{{ presentarReferencia(actual.llamada) }}</template>
    <template #campo-seguimiento="{ registro: actual }">{{ presentarReferencia(actual.seguimiento) }}</template>
    <template #campo-responsableComercial="{ registro: actual }">{{ presentarReferencia(actual.responsableComercial) }}</template>
  </PaginaDetalle>
</template>

<style scoped>
.crm-demostracion { width: fit-content; padding: .25rem .5rem; border-radius: var(--erp-radio-sm); background: var(--erp-color-superficie-secundaria); }
.reprogramar-seguimiento { display: grid; gap: var(--erp-espacio-1); }
</style>
