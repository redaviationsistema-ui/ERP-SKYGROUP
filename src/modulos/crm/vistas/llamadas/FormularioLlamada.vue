<script setup>
import { computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import PaginaCreacion from '@/compartido/componentes/crud/PaginaCreacion.vue'
import PaginaEdicion from '@/compartido/componentes/crud/PaginaEdicion.vue'
import { useProteccionFormulario } from '@/compartido/composables/useProteccionFormulario'
import { useFormatosRegionales } from '@/compartido/composables/useFormatosRegionales'
import { useContextoLlamadaCotizacion } from '../../composables/useContextoLlamadaCotizacion'
import { useLlamadas } from '../../composables/useLlamadas'
import { useRelacionesComerciales } from '../../composables/useRelacionesComerciales'
import { useEstadoCrm } from '../../composables/useEstadoCrm'
import { LlamadaFormularioActualizacionSchema, LlamadaFormularioCreacionSchema } from '../../contratos/llamadas.contratos'
import { crearConfiguracionFormularioLlamada } from '../../configuraciones/llamadas-formulario.configuracion'
import { puedeVincularLlamadaCotizacion, servicioLlamadas } from '../../servicios/llamadas.servicio'
import EntradaFechaHoraCrm from '../../componentes/EntradaFechaHoraCrm.vue'

const propiedades = defineProps({ modo: { type: String, default: 'crear' } })
const ruta = useRoute()
const router = useRouter()
const { t } = useI18n({ useScope: 'global' })
const formatos = useFormatosRegionales()
const { demostracion, sesion } = useEstadoCrm()
const relaciones = useRelacionesComerciales({ incluirEmpresas: true, incluirClientes: true, incluirProspectos: true, incluirContactos: true, incluirOportunidades: true })
const idCotizacion = computed(() => propiedades.modo === 'crear' ? ruta.query.cotizacion : undefined)
const contextoCotizacion = useContextoLlamadaCotizacion(idCotizacion, { escritura: true })
const vinculo = contextoCotizacion.consulta.registro
const errorCotizacion = computed(() => contextoCotizacion.errorDisponibilidad.value ?? contextoCotizacion.consulta.error.value)
const tieneCotizacion = computed(() => idCotizacion.value !== undefined)
let claveProgramacion = null
watch([idCotizacion, () => sesion.contextoEmpresarial.value], () => { claveProgramacion = null })
const valoresIniciales = {
  asunto: '', direccion: 'saliente', empresa: '', cliente: '', contacto: '', prospecto: '', oportunidad: '',
  telefono: '', responsableComercial: null, fechaHoraProgramada: null, observaciones: '', estado: 'programada',
}
const esquema = propiedades.modo === 'crear' ? LlamadaFormularioCreacionSchema : LlamadaFormularioActualizacionSchema
function adaptarReferencia(valor) { return valor && typeof valor === 'object' ? String(valor.id) : valor ?? '' }
function adaptarRegistro(registro) {
  return Object.fromEntries(Object.entries({
    asunto: registro.asunto,
    direccion: registro.direccion,
    empresa: adaptarReferencia(registro.empresa),
    cliente: adaptarReferencia(registro.cliente),
    contacto: adaptarReferencia(registro.contacto),
    prospecto: adaptarReferencia(registro.prospecto),
    oportunidad: adaptarReferencia(registro.oportunidad),
    telefono: registro.telefono ?? '',
    responsableComercial: adaptarReferencia(registro.responsableComercial),
    fechaHoraProgramada: registro.fechaHoraProgramada ?? null,
    observaciones: registro.observaciones ?? '',
  }))
}
function construirPayload({ datos }) {
  const payload = {
    asunto: datos.asunto,
    direccion: datos.direccion,
    empresa: datos.empresa || null,
    cliente: datos.cliente || vinculo.value?.cliente || null,
    contacto: datos.contacto || vinculo.value?.contacto || null,
    prospecto: datos.prospecto || null,
    oportunidad: datos.oportunidad || null,
    telefono: datos.telefono || null,
    responsableComercial: datos.responsableComercial || null,
    fechaHoraProgramada: datos.fechaHoraProgramada || null,
    observaciones: datos.observaciones || null,
  }
  if (propiedades.modo === 'editar') return payload
  return { ...payload, estado: 'programada', ...(vinculo.value ? { cotizacionId: vinculo.value.cotizacion.id, claveProgramacion } : {}) }
}
const llamada = useLlamadas({
  modo: 'formulario', valoresIniciales, esquema, adaptarRegistro, construirPayload,
})
const proteccion = useProteccionFormulario(llamada.formulario)
const referencia = computed(() => ruta.params.id)
const configuracion = computed(() => crearConfiguracionFormularioLlamada(relaciones, t))
const disponible = computed(() => demostracion.value || servicioLlamadas.disponible)
const errorCarga = computed(() => {
  if (!disponible.value) return { tipo: 'disponibilidad', claveMensaje: 'crm.llamadas.noDisponible' }
  if (llamada.registro.value?.cotizacion && !puedeVincularLlamadaCotizacion()) {
    return { tipo: 'autorizacion', claveMensaje: 'errores.api.accesoDenegado' }
  }
  return llamada.errorConsulta.value
})

watch([referencia, disponible, () => sesion.contextoEmpresarial.value], ([id, activa]) => {
  if (propiedades.modo === 'editar' && activa && id) void llamada.iniciarEdicion(id).catch(() => {})
}, { immediate: true })
const guardarDeshabilitado = computed(() => !disponible.value
  || (tieneCotizacion.value && (errorCotizacion.value || !vinculo.value || !llamada.formulario.obtenerValor('fechaHoraProgramada'))))
async function guardar() {
  if (guardarDeshabilitado.value || (propiedades.modo === 'editar' && errorCarga.value)) return
  if (vinculo.value && !claveProgramacion) claveProgramacion = crypto.randomUUID()
  const respuesta = await llamada.guardar()
  const confirmado = respuesta?.datos
  if (confirmado?.id) await router.push({ name: 'crm-llamada-detalle', params: { id: propiedades.modo === 'crear' ? confirmado.id : referencia.value } })
}
function salir() {
  const id = vinculo.value?.cotizacion.id ?? llamada.registro.value?.cotizacion?.id
  void router.push(id == null ? { name: 'crm-llamadas' } : { name: 'crm-cotizacion-llamadas', params: { id } })
}
</script>

<template>
  <PaginaCreacion v-if="modo === 'crear'" clave-titulo="crm.llamadas.crear.titulo" :configuracion="configuracion" :formulario="llamada.formulario" :proteccion="proteccion" :error-guardado="llamada.errorGuardado.value"
    :cargando="contextoCotizacion.consulta.cargando.value" :error-carga="errorCotizacion" mostrar-regreso
    :acciones="{ guardar: { deshabilitado: Boolean(guardarDeshabilitado) } }" @reintentar-carga="contextoCotizacion.cargar" @guardar="guardar" @salir="salir" @restablecer="llamada.restablecer">
    <template #encabezado>
      <p v-if="demostracion" class="crm-demostracion" role="status">{{ t('crm.empresas.demostracion') }}</p>
      <p v-if="vinculo">{{ t('crm.llamadas.campos.cotizacion') }}: {{ vinculo.cotizacion.folio ?? vinculo.cotizacion.id }} ·
        {{ vinculo.ejecutivoHistorico?.nombre ?? t('crm.asignacionesCotizacion.sinAsignar') }}</p>
      <p v-if="vinculo">{{ t('crm.llamadas.cotizacion.fechaRequerida') }}</p>
    </template>
    <template #campo-fechaHoraProgramada="{ id, valor, actualizar, tocar, deshabilitado }"><EntradaFechaHoraCrm :id="id" :model-value="valor" :zona-horaria="formatos.zonaHorariaActiva.value" :deshabilitado="deshabilitado" @update:model-value="actualizar" @blur="tocar" /></template>
  </PaginaCreacion>
  <PaginaEdicion v-else :clave-titulo="'crm.llamadas.editar.titulo'" :configuracion="configuracion" :recurso="llamada" :proteccion="proteccion" :referencia="referencia" :error-carga="errorCarga" mostrar-regreso permitir-reintentar-carga @guardar="guardar" @salir="salir" @restablecer="llamada.restablecer" @reintentar-carga="llamada.iniciarEdicion(referencia)">
    <template v-if="demostracion" #encabezado><p class="crm-demostracion" role="status">{{ t('crm.empresas.demostracion') }}</p></template>
    <template #campo-fechaHoraProgramada="{ id, valor, actualizar, tocar, deshabilitado }"><EntradaFechaHoraCrm :id="id" :model-value="valor" :zona-horaria="formatos.zonaHorariaActiva.value" :deshabilitado="deshabilitado" @update:model-value="actualizar" @blur="tocar" /></template>
  </PaginaEdicion>
</template>

<style scoped>
.crm-demostracion { width: fit-content; padding: .25rem .5rem; border-radius: var(--erp-radio-sm); background: var(--erp-color-superficie-secundaria); }
</style>
