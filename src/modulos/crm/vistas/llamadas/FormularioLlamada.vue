<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import PaginaCreacion from '@/compartido/componentes/crud/PaginaCreacion.vue'
import PaginaEdicion from '@/compartido/componentes/crud/PaginaEdicion.vue'
import { useProteccionFormulario } from '@/compartido/composables/useProteccionFormulario'
import { useFormatosRegionales } from '@/compartido/composables/useFormatosRegionales'
import { useLlamadas } from '../../composables/useLlamadas'
import { useRelacionesComerciales } from '../../composables/useRelacionesComerciales'
import { useEstadoCrm } from '../../composables/useEstadoCrm'
import { LlamadaActualizacionSchema, LlamadaCreacionSchema } from '../../contratos/llamadas.contratos'
import { crearConfiguracionFormularioLlamada } from '../../configuraciones/llamadas-formulario.configuracion'
import { servicioLlamadas } from '../../servicios'
import EntradaFechaHoraCrm from '../../componentes/EntradaFechaHoraCrm.vue'

const propiedades = defineProps({ modo: { type: String, default: 'crear' } })
const ruta = useRoute()
const router = useRouter()
const { t } = useI18n({ useScope: 'global' })
const formatos = useFormatosRegionales()
const { demostracion } = useEstadoCrm()
const relaciones = useRelacionesComerciales({ incluirEmpresas: true, incluirClientes: true, incluirProspectos: true, incluirContactos: true, incluirOportunidades: true })
const valoresIniciales = {
  asunto: '', direccion: 'saliente', empresa: '', cliente: '', contacto: '', prospecto: '', oportunidad: '',
  telefono: '', responsableComercial: null, fechaHoraProgramada: null, observaciones: '', estado: 'programada',
}
const esquema = propiedades.modo === 'crear' ? LlamadaCreacionSchema : LlamadaActualizacionSchema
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
    cliente: datos.cliente || null,
    contacto: datos.contacto || null,
    prospecto: datos.prospecto || null,
    oportunidad: datos.oportunidad || null,
    telefono: datos.telefono || null,
    responsableComercial: datos.responsableComercial || null,
    fechaHoraProgramada: datos.fechaHoraProgramada || null,
    observaciones: datos.observaciones || null,
  }
  return propiedades.modo === 'crear' ? { ...payload, estado: 'programada' } : payload
}
const llamada = useLlamadas({
  modo: 'formulario', valoresIniciales, esquema, adaptarRegistro, construirPayload,
})
const proteccion = useProteccionFormulario(llamada.formulario)
const referencia = computed(() => ruta.params.id)
const configuracion = computed(() => crearConfiguracionFormularioLlamada(relaciones, t))
const disponible = computed(() => demostracion.value || servicioLlamadas.disponible)
const errorCarga = computed(() => !disponible.value ? { tipo: 'disponibilidad', claveMensaje: 'crm.llamadas.noDisponible' } : llamada.errorConsulta.value)

async function guardar() {
  const respuesta = await llamada.guardar()
  const confirmado = respuesta?.datos ?? llamada.resultado.value?.datos
  if (confirmado?.id) await router.push({ name: 'crm-llamada-detalle', params: { id: propiedades.modo === 'crear' ? confirmado.id : referencia.value } })
}
function salir() { void router.push({ name: 'crm-llamadas' }) }
</script>

<template>
  <PaginaCreacion v-if="modo === 'crear'" clave-titulo="crm.llamadas.crear.titulo" :configuracion="configuracion" :formulario="llamada.formulario" :proteccion="proteccion" :error-guardado="llamada.errorGuardado.value" @guardar="guardar" @salir="salir" @restablecer="llamada.restablecer">
    <template v-if="demostracion" #encabezado><p class="crm-demostracion" role="status">{{ t('crm.empresas.demostracion') }}</p></template>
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
