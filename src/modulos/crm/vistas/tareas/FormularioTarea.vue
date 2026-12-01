<script setup>
import { useContextoCompromisoCotizacion } from '../../composables/useContextoCompromisoCotizacion'
import { puedeGestionarCompromiso } from '../../servicios/contexto-compromiso-cotizacion'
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
const contexto = useContextoCompromisoCotizacion('tareas', {
  cotizacion: () => propiedades.modo === 'crear' ? ruta.query.cotizacion : undefined,
  llamada: () => propiedades.modo === 'crear' ? ruta.query.llamada : undefined,
  escritura: true,
})
const { datos: vinculo, error: errorVinculo, cargando: cargandoVinculo, requerido: contextoRequerido } = contexto
const bloquearCreacion = computed(() => contextoRequerido.value && !vinculo.value)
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
  return { ...Object.fromEntries(clavesEditables.map((clave) => [clave, datos[clave] === '' ? null : datos[clave]])),
    ...(propiedades.modo === 'crear' ? contexto.referenciaCreacion() : {}) }
}
const recurso = useTareas({ modo: 'formulario', valoresIniciales, esquema: propiedades.modo === 'crear' ? TareaCreacionSchema : TareaActualizacionSchema, adaptarRegistro, construirPayload })
const proteccion = useProteccionFormulario(recurso.formulario)
const configuracion = computed(() => crearConfiguracionTarea(relaciones, t, propiedades.modo))
const errorCarga = computed(() => {
  if (!demostracion.value && !servicioTareas.disponible) return { tipo: 'disponibilidad', claveMensaje: 'crm.tareas.noDisponible' }
  if (recurso.registro.value?.cotizacion && !puedeGestionarCompromiso('tareas')) {
    return { tipo: 'autorizacion', claveMensaje: 'errores.api.accesoDenegado' }
  }
  return recurso.errorConsulta.value
})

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
    if (campo === 'llamada' || (contextoRequerido.value && ['cliente', 'contacto'].includes(campo))) continue
    const id = query[campo]
    if (typeof id !== 'string' || !id) continue
    const respuesta = await servicios[nombres[recursoRelacionado]].consultar(id).catch(() => undefined)
    if (revision !== revisionContextual) return
    if (respuesta?.datos?.id != null) recurso.formulario.establecerValor(campo, String(respuesta.datos.id))
  }
}
watch(() => JSON.stringify(ruta.query), () => { void prefijarRelaciones(ruta.query) })
watch(() => [sesion.contextoEmpresarial.value?.empresaId, sesion.contextoEmpresarial.value?.sucursalId, sesion.usuarioActual.value?.id], () => {
  revisionContextual += 1
  if (propiedades.modo === 'editar' && ruta.params.id) void recurso.iniciarEdicion(ruta.params.id).catch(() => {})
  else { recurso.restablecer(); void prefijarRelaciones(ruta.query) }
  void relaciones.cargar()
}, { immediate: true })
watch(vinculo, (actual, anterior) => {
  if (!actual && anterior) {
    recurso.restablecer()
    return
  }
  if (!actual) return
  const origen = actual.origen
  for (const campo of ['llamada', 'empresa', 'cliente', 'contacto', 'prospecto', 'oportunidad']) {
    const valor = campo === 'llamada' ? origen?.id : origen?.[campo] ?? actual[campo]
    if (valor != null) recurso.formulario.establecerValor(campo, idReferencia(valor))
  }
})
async function guardar() {
  if (bloquearCreacion.value || (recurso.registro.value?.cotizacion && !puedeGestionarCompromiso('tareas'))) return
  const respuesta = await recurso.guardar()
  const registro = respuesta?.datos
  if (registro?.id) await router.push({ name: 'crm-tarea-detalle', params: { id: propiedades.modo === 'crear' ? registro.id : ruta.params.id } })
}
function salir() { void router.push({ name: 'crm-tareas' }) }
</script>

<template>
  <PaginaCreacion v-if="modo === 'crear'" clave-titulo="crm.tareas.crear.titulo" :configuracion="configuracion" :formulario="recurso.formulario" :proteccion="proteccion" :error-guardado="recurso.errorGuardado.value"
    :error-carga="errorVinculo" :cargando="cargandoVinculo" :acciones="{ guardar: { deshabilitado: bloquearCreacion } }"
    @guardar="guardar" @salir="salir" @restablecer="recurso.restablecer">
    <template #encabezado>
      <p v-if="demostracion" class="crm-demostracion" role="status">{{ t('crm.empresas.demostracion') }}</p>
      <p v-if="vinculo?.cotizacion">{{ t('crm.compromisosCotizacion.folio') }}: {{ vinculo.cotizacion.folio ?? vinculo.cotizacion.id }}</p>
      <p v-if="vinculo?.origen">{{ t('crm.compromisosCotizacion.llamadaOrigen') }}: {{ vinculo.origen.asunto }}</p>
    </template>
    <template v-for="campo in ['inicioPrevisto', 'venceEn']" :key="campo" #[`campo-${campo}`]="{ id, valor, actualizar, tocar, deshabilitado }"><EntradaFechaHoraCrm :id="id" :model-value="valor" :zona-horaria="formatos.zonaHorariaActiva.value" :deshabilitado="deshabilitado" @update:model-value="actualizar" @blur="tocar" /></template>
  </PaginaCreacion>
  <PaginaEdicion v-else clave-titulo="crm.tareas.editar.titulo" :configuracion="configuracion" :recurso="recurso" :proteccion="proteccion" :referencia="ruta.params.id" :error-carga="errorCarga" mostrar-regreso permitir-reintentar-carga @guardar="guardar" @salir="salir" @restablecer="recurso.restablecer" @reintentar-carga="recurso.iniciarEdicion(ruta.params.id)">
    <template v-if="demostracion" #encabezado><p role="status" class="crm-demostracion">{{ t('crm.empresas.demostracion') }}</p></template>
    <template v-for="campo in ['inicioPrevisto', 'venceEn']" :key="campo" #[`campo-${campo}`]="{ id, valor, actualizar, tocar, deshabilitado }"><EntradaFechaHoraCrm :id="id" :model-value="valor" :zona-horaria="formatos.zonaHorariaActiva.value" :deshabilitado="deshabilitado" @update:model-value="actualizar" @blur="tocar" /></template>
  </PaginaEdicion>
</template>
<style scoped>.crm-demostracion { width: fit-content; padding: .25rem .5rem; border-radius: var(--erp-radio-sm); background: var(--erp-color-superficie-secundaria); }</style>
