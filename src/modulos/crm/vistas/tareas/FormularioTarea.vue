<script setup>
import { computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import PaginaCreacion from '@/compartido/componentes/crud/PaginaCreacion.vue'
import PaginaEdicion from '@/compartido/componentes/crud/PaginaEdicion.vue'
import { useProteccionFormulario } from '@/compartido/composables/useProteccionFormulario'
import { useFormatosRegionales } from '@/compartido/composables/useFormatosRegionales'
import { useRelacionesComerciales } from '../../composables/useRelacionesComerciales'
import { useTareas } from '../../composables/useTareas'
import { useEstadoCrm } from '../../composables/useEstadoCrm'
import { servicioTareas } from '../../servicios/tareas.servicio'
import { TareaCreacionSchema, TareaActualizacionSchema } from '../../contratos/tareas.contratos'
import { crearConfiguracionTarea } from '../../configuraciones/tareas-formulario.configuracion'
import EntradaFechaHoraCrm from '../../componentes/EntradaFechaHoraCrm.vue'

const propiedades = defineProps({ modo: { type: String, default: 'crear' } })
const ruta = useRoute()
const router = useRouter()
const { t } = useI18n({ useScope: 'global' })
const formatos = useFormatosRegionales()
const { demostracion, sesion } = useEstadoCrm()
const relaciones = useRelacionesComerciales({ incluirEmpresas: true, incluirClientes: true, incluirContactos: true, incluirProspectos: true, incluirOportunidades: true, incluirLlamadas: true, incluirSeguimientos: true, incluirActividades: true, incluirResponsables: true })
const valoresIniciales = {
  titulo: '', descripcion: '', tipo: 'otro', prioridad: 'normal', responsableAsignado: '',
  empresa: '', cliente: '', contacto: '', prospecto: '', oportunidad: '', llamada: '', seguimiento: '', actividad: '',
  inicioPrevisto: null, venceEn: null, observaciones: '',
}
const clavesEditables = Object.keys(valoresIniciales).filter((clave) => propiedades.modo === 'crear' || clave !== 'responsableAsignado')
function idReferencia(valor) { return valor && typeof valor === 'object' ? String(valor.id) : valor ?? '' }
function adaptarRegistro(registro) {
  return Object.fromEntries(clavesEditables.map((clave) => [clave, ['empresa', 'cliente', 'contacto', 'prospecto', 'oportunidad', 'llamada', 'seguimiento', 'actividad', 'responsableAsignado'].includes(clave) ? idReferencia(registro[clave]) : registro[clave] ?? null]))
}
function construirPayload({ datos }) {
  return Object.fromEntries(clavesEditables.map((clave) => [clave, datos[clave] === '' ? null : datos[clave]]))
}
const recurso = useTareas({ modo: 'formulario', valoresIniciales, esquema: propiedades.modo === 'crear' ? TareaCreacionSchema : TareaActualizacionSchema, adaptarRegistro, construirPayload })
const proteccion = useProteccionFormulario(recurso.formulario)
const configuracion = computed(() => crearConfiguracionTarea(relaciones, t, propiedades.modo))
const errorCarga = computed(() => !demostracion.value && !servicioTareas.disponible ? { tipo: 'disponibilidad', claveMensaje: 'crm.tareas.noDisponible' } : recurso.errorConsulta.value)

let revisionContextual = 0
async function prefijarRelaciones(query) {
  const revision = ++revisionContextual
  if (propiedades.modo !== 'crear' || !demostracion.value) return
  const mapping = {
    empresa: 'empresas', cliente: 'clientes', contacto: 'contactos', prospecto: 'prospectos', oportunidad: 'oportunidades',
    llamada: 'llamadas', seguimiento: 'seguimientos', actividad: 'actividades',
  }
  const servicios = await import('../../servicios')
  const nombres = { empresas: 'servicioEmpresas', clientes: 'servicioClientes', contactos: 'servicioContactos', prospectos: 'servicioProspectos', oportunidades: 'servicioOportunidades', llamadas: 'servicioLlamadas', seguimientos: 'servicioSeguimientos', actividades: 'servicioActividades' }
  for (const [campo, recursoRelacionado] of Object.entries(mapping)) {
    const id = query[campo]
    if (typeof id !== 'string' || !id) continue
    const respuesta = await servicios[nombres[recursoRelacionado]].consultar(id).catch(() => undefined)
    if (revision !== revisionContextual) return
    if (respuesta?.datos?.id != null) recurso.formulario.establecerValor(campo, String(respuesta.datos.id))
  }
}
watch(() => JSON.stringify(ruta.query), () => { void prefijarRelaciones(ruta.query) }, { immediate: true })
watch(() => [sesion.contextoEmpresarial.value?.empresaId, sesion.contextoEmpresarial.value?.sucursalId, sesion.usuarioActual.value?.id], () => {
  revisionContextual += 1
  if (propiedades.modo === 'editar' && ruta.params.id) void recurso.iniciarEdicion(ruta.params.id)
  else { recurso.restablecer(); void prefijarRelaciones(ruta.query) }
  void relaciones.cargar()
}, { immediate: true })
async function guardar() {
  const respuesta = await recurso.guardar()
  const registro = respuesta?.datos ?? recurso.resultado.value?.datos
  if (registro?.id) await router.push({ name: 'crm-tarea-detalle', params: { id: propiedades.modo === 'crear' ? registro.id : ruta.params.id } })
}
function salir() { void router.push({ name: 'crm-tareas' }) }
</script>

<template>
  <PaginaCreacion v-if="modo === 'crear'" clave-titulo="crm.tareas.crear.titulo" :configuracion="configuracion" :formulario="recurso.formulario" :proteccion="proteccion" :error-guardado="recurso.errorGuardado.value" @guardar="guardar" @salir="salir" @restablecer="recurso.restablecer">
    <template v-if="demostracion" #encabezado><p role="status" class="crm-demostracion">{{ t('crm.empresas.demostracion') }}</p></template>
    <template v-for="campo in ['inicioPrevisto', 'venceEn']" :key="campo" #[`campo-${campo}`]="{ id, valor, actualizar, tocar, deshabilitado }"><EntradaFechaHoraCrm :id="id" :model-value="valor" :zona-horaria="formatos.zonaHorariaActiva.value" :deshabilitado="deshabilitado" @update:model-value="actualizar" @blur="tocar" /></template>
  </PaginaCreacion>
  <PaginaEdicion v-else clave-titulo="crm.tareas.editar.titulo" :configuracion="configuracion" :recurso="recurso" :proteccion="proteccion" :referencia="ruta.params.id" :error-carga="errorCarga" mostrar-regreso permitir-reintentar-carga @guardar="guardar" @salir="salir" @restablecer="recurso.restablecer" @reintentar-carga="recurso.iniciarEdicion(ruta.params.id)">
    <template v-if="demostracion" #encabezado><p role="status" class="crm-demostracion">{{ t('crm.empresas.demostracion') }}</p></template>
    <template v-for="campo in ['inicioPrevisto', 'venceEn']" :key="campo" #[`campo-${campo}`]="{ id, valor, actualizar, tocar, deshabilitado }"><EntradaFechaHoraCrm :id="id" :model-value="valor" :zona-horaria="formatos.zonaHorariaActiva.value" :deshabilitado="deshabilitado" @update:model-value="actualizar" @blur="tocar" /></template>
  </PaginaEdicion>
</template>
<style scoped>.crm-demostracion { width: fit-content; padding: .25rem .5rem; border-radius: var(--erp-radio-sm); background: var(--erp-color-superficie-secundaria); }</style>
