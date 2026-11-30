<script setup>
import { computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import PaginaCreacion from '@/compartido/componentes/crud/PaginaCreacion.vue'
import PaginaEdicion from '@/compartido/componentes/crud/PaginaEdicion.vue'
import { useProteccionFormulario } from '@/compartido/composables/useProteccionFormulario'
import { useFormatosRegionales } from '@/compartido/composables/useFormatosRegionales'
import { useRelacionesComerciales } from '../composables/useRelacionesComerciales'
import { useEstadoCrm } from '../composables/useEstadoCrm'
import { useSeguimientos } from '../composables/useSeguimientos'
import { useActividades } from '../composables/useActividades'
import { servicioSeguimientos, servicioActividades, servicioLlamadas } from '../servicios'
import { SeguimientoActualizacionSchema, SeguimientoCreacionSchema } from '../contratos/seguimientos.contratos'
import { ActividadActualizacionSchema, ActividadCreacionSchema } from '../contratos/actividades.contratos'
import { LlamadaLecturaSchema } from '../contratos/llamadas.contratos'
import { crearConfiguracionSeguimiento, crearConfiguracionActividad } from '../configuraciones/seguimientos.configuracion-formularios'
import EntradaFechaHoraCrm from '../componentes/EntradaFechaHoraCrm.vue'

const propiedades = defineProps({ recurso: { type: String, required: true }, modo: { type: String, default: 'crear' } })
const ruta = useRoute()
const router = useRouter()
const { t } = useI18n({ useScope: 'global' })
const formatos = useFormatosRegionales()
const { demostracion } = useEstadoCrm()
const esSeguimiento = computed(() => propiedades.recurso === 'seguimientos')
const prefijo = computed(() => esSeguimiento.value ? 'crm.seguimientos' : 'crm.actividades')
const nombreRecurso = computed(() => esSeguimiento.value ? 'crm-seguimiento' : 'crm-actividad')
const servicio = computed(() => esSeguimiento.value ? servicioSeguimientos : servicioActividades)
const relaciones = useRelacionesComerciales({ incluirEmpresas: true, incluirClientes: true, incluirProspectos: true, incluirContactos: true, incluirOportunidades: true, incluirLlamadas: true, incluirSeguimientos: !esSeguimiento.value })
const valoresIniciales = esSeguimiento.value
  ? { asunto: '', descripcion: '', tipo: 'llamada', empresa: '', cliente: '', contacto: '', prospecto: '', oportunidad: '', llamada: '', responsableComercial: null, fechaHoraProgramada: null, prioridad: 'normal', estado: 'programado', proximoSeguimiento: null, observaciones: '' }
  : { tipo: 'nota', asunto: '', descripcion: '', fechaHora: new Date().toISOString(), empresa: '', cliente: '', contacto: '', prospecto: '', oportunidad: '', llamada: '', seguimiento: '', responsableComercial: null, resultado: '', estado: 'registrada', observaciones: '' }
const esquema = esSeguimiento.value
  ? propiedades.modo === 'crear' ? SeguimientoCreacionSchema : SeguimientoActualizacionSchema
  : propiedades.modo === 'crear' ? ActividadCreacionSchema : ActividadActualizacionSchema
function idReferencia(valor) { return valor && typeof valor === 'object' ? String(valor.id) : valor ?? '' }
function adaptarRegistro(registro) {
  const claves = Object.keys(valoresIniciales).filter((clave) => propiedades.modo !== 'editar' || !['estado'].includes(clave))
  return Object.fromEntries(claves.map((clave) => {
    const valor = registro[clave]
    if (['empresa', 'cliente', 'contacto', 'prospecto', 'oportunidad', 'llamada', 'seguimiento', 'responsableComercial'].includes(clave)) return [clave, idReferencia(valor)]
    return [clave, valor ?? (['observaciones', 'descripcion', 'resultado'].includes(clave) ? '' : valor)]
  }))
}
function construirPayload({ datos }) {
  const claves = esSeguimiento.value
    ? ['asunto', 'descripcion', 'tipo', 'empresa', 'cliente', 'contacto', 'prospecto', 'oportunidad', 'llamada', 'responsableComercial', 'fechaHoraProgramada', 'prioridad', 'proximoSeguimiento', 'observaciones']
    : ['tipo', 'asunto', 'descripcion', 'fechaHora', 'empresa', 'cliente', 'contacto', 'prospecto', 'oportunidad', 'llamada', 'seguimiento', 'responsableComercial', 'resultado', 'observaciones']
  const payload = Object.fromEntries(claves.map((clave) => [clave, datos[clave] === '' ? null : datos[clave]]))
  return propiedades.modo === 'crear' ? { ...payload, estado: esSeguimiento.value ? datos.estado : 'registrada' } : payload
}
const recurso = esSeguimiento.value
  ? useSeguimientos({ modo: 'formulario', valoresIniciales, esquema, adaptarRegistro, construirPayload })
  : useActividades({ modo: 'formulario', valoresIniciales, esquema, adaptarRegistro, construirPayload })
const proteccion = useProteccionFormulario(recurso.formulario)
const configuracion = computed(() => esSeguimiento.value
  ? crearConfiguracionSeguimiento(relaciones, t, propiedades.modo)
  : crearConfiguracionActividad(relaciones, t))
const disponible = computed(() => demostracion.value || servicio.value.disponible)
const errorCarga = computed(() => !disponible.value ? { tipo: 'disponibilidad', claveMensaje: `${prefijo.value}.noDisponible` } : recurso.errorConsulta.value)
const campoFecha = computed(() => esSeguimiento.value ? 'fechaHoraProgramada' : 'fechaHora')

async function prefijarLlamada(identificador) {
  if (!demostracion.value || !identificador || !LlamadaLecturaSchema.shape.id.safeParse(identificador).success) return
  const respuesta = await servicioLlamadas.consultar(identificador).catch(() => undefined)
  const validada = LlamadaLecturaSchema.safeParse(respuesta?.datos)
  if (!validada.success) return
  for (const campo of ['llamada', 'empresa', 'cliente', 'contacto', 'prospecto', 'oportunidad']) {
    const valor = campo === 'llamada' ? validada.data.id : idReferencia(validada.data[campo])
    if (valor) recurso.formulario.establecerValor(campo, valor)
  }
}
watch(() => ruta.query.llamada, (valor) => { if (typeof valor === 'string') void prefijarLlamada(valor) }, { immediate: true })
async function guardar() {
  const respuesta = await recurso.guardar()
  const confirmado = respuesta?.datos ?? recurso.resultado.value?.datos
  if (confirmado?.id) await router.push({ name: `${nombreRecurso.value}-detalle`, params: { id: propiedades.modo === 'crear' ? confirmado.id : ruta.params.id } })
}
function salir() { void router.push({ name: esSeguimiento.value ? 'crm-seguimientos' : 'crm-actividades' }) }
</script>

<template>
  <PaginaCreacion v-if="modo === 'crear'" :clave-titulo="`${prefijo}.crear.titulo`" :configuracion="configuracion" :formulario="recurso.formulario" :proteccion="proteccion" :error-guardado="recurso.errorGuardado.value" @guardar="guardar" @salir="salir" @restablecer="recurso.restablecer">
    <template v-if="demostracion" #encabezado><p class="crm-demostracion" role="status">{{ t('crm.empresas.demostracion') }}</p></template>
    <template #[`campo-${campoFecha}`]="{ id, valor, actualizar, tocar, deshabilitado }"><EntradaFechaHoraCrm :id="id" :model-value="valor" :zona-horaria="formatos.zonaHorariaActiva.value" :deshabilitado="deshabilitado" @update:model-value="actualizar" @blur="tocar" /></template>
    <template v-if="esSeguimiento" #campo-proximoSeguimiento="{ id, valor, actualizar, tocar, deshabilitado }"><EntradaFechaHoraCrm :id="id" :model-value="valor" :zona-horaria="formatos.zonaHorariaActiva.value" :deshabilitado="deshabilitado" @update:model-value="actualizar" @blur="tocar" /></template>
  </PaginaCreacion>
  <PaginaEdicion v-else :clave-titulo="`${prefijo}.editar.titulo`" :configuracion="configuracion" :recurso="recurso" :proteccion="proteccion" :referencia="ruta.params.id" :error-carga="errorCarga" mostrar-regreso permitir-reintentar-carga @guardar="guardar" @salir="salir" @restablecer="recurso.restablecer" @reintentar-carga="recurso.iniciarEdicion(ruta.params.id)">
    <template v-if="demostracion" #encabezado><p class="crm-demostracion" role="status">{{ t('crm.empresas.demostracion') }}</p></template>
    <template #[`campo-${campoFecha}`]="{ id, valor, actualizar, tocar, deshabilitado }"><EntradaFechaHoraCrm :id="id" :model-value="valor" :zona-horaria="formatos.zonaHorariaActiva.value" :deshabilitado="deshabilitado" @update:model-value="actualizar" @blur="tocar" /></template>
    <template v-if="esSeguimiento" #campo-proximoSeguimiento="{ id, valor, actualizar, tocar, deshabilitado }"><EntradaFechaHoraCrm :id="id" :model-value="valor" :zona-horaria="formatos.zonaHorariaActiva.value" :deshabilitado="deshabilitado" @update:model-value="actualizar" @blur="tocar" /></template>
  </PaginaEdicion>
</template>
<style scoped>.crm-demostracion { width: fit-content; padding: .25rem .5rem; border-radius: var(--erp-radio-sm); background: var(--erp-color-superficie-secundaria); }</style>
