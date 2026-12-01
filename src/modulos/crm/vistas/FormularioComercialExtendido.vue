<script setup>
import { useContextoCompromisoCotizacion } from '../composables/useContextoCompromisoCotizacion'
import { puedeGestionarCompromiso } from '../servicios/contexto-compromiso-cotizacion'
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
import { servicioSeguimientos, servicioActividades } from '../servicios'
import { SeguimientoActualizacionSchema, SeguimientoCreacionSchema } from '../contratos/seguimientos.contratos'
import { ActividadActualizacionSchema, ActividadCreacionSchema } from '../contratos/actividades.contratos'
import { crearConfiguracionSeguimiento, crearConfiguracionActividad } from '../configuraciones/seguimientos.configuracion-formularios'
import { useDirectorioEjecutivosCotizacion } from '../composables/useAsignacionesCotizacion'
import EntradaFechaHoraCrm from '../componentes/EntradaFechaHoraCrm.vue'

const propiedades = defineProps({ recurso: { type: String, required: true }, modo: { type: String, default: 'crear' } })
const ruta = useRoute()
const router = useRouter()
const { t } = useI18n({ useScope: 'global' })
const formatos = useFormatosRegionales()
const { demostracion, sesion } = useEstadoCrm()
const esSeguimiento = computed(() => propiedades.recurso === 'seguimientos')
const prefijo = computed(() => esSeguimiento.value ? 'crm.seguimientos' : 'crm.actividades')
const nombreRecurso = computed(() => esSeguimiento.value ? 'crm-seguimiento' : 'crm-actividad')
const servicio = computed(() => esSeguimiento.value ? servicioSeguimientos : servicioActividades)
const relaciones = useRelacionesComerciales({ incluirEmpresas: true, incluirClientes: true, incluirProspectos: true, incluirContactos: true, incluirOportunidades: true, incluirLlamadas: true, incluirSeguimientos: !esSeguimiento.value })
const contexto = useContextoCompromisoCotizacion(() => propiedades.recurso, {
  cotizacion: () => propiedades.modo === 'crear' ? ruta.query.cotizacion : undefined,
  llamada: () => propiedades.modo === 'crear' ? ruta.query.llamada : undefined,
  escritura: true,
})
const { datos: vinculo, error: errorVinculo, cargando: cargandoVinculo, requerido: contextoRequerido } = contexto
const bloquearCreacion = computed(() => contextoRequerido.value && !vinculo.value)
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
  return propiedades.modo === 'crear' ? { ...payload, estado: esSeguimiento.value ? datos.estado : 'registrada', ...contexto.referenciaCreacion() } : payload
}
const recurso = esSeguimiento.value
  ? useSeguimientos({ modo: 'formulario', valoresIniciales, esquema, adaptarRegistro, construirPayload })
  : useActividades({ modo: 'formulario', valoresIniciales, esquema, adaptarRegistro, construirPayload })
const proteccion = useProteccionFormulario(recurso.formulario)
const { ejecutivos, listo } = useDirectorioEjecutivosCotizacion()
const configuracion = computed(() => {
  const base = esSeguimiento.value ? crearConfiguracionSeguimiento(relaciones, t, propiedades.modo)
    : crearConfiguracionActividad(relaciones, t)
  if (!vinculo.value?.cotizacion && !recurso.registro.value?.cotizacion) return base
  const opciones = ejecutivos.value.map(({ id, nombre }) => ({ valor: id, etiqueta: nombre }))
  const anterior = recurso.registro.value?.responsableComercial
  if (anterior?.id && !opciones.some(({ valor }) => String(valor) === String(anterior.id))) {
    opciones.push({ valor: anterior.id, etiqueta: anterior.nombre, deshabilitado: true })
  }
  return { ...base, campos: base.campos.map((campo) => campo.id === 'responsable'
    ? { ...campo, opciones, deshabilitado: !listo.value, propiedades: { permitirLimpiar: true } } : campo) }
})
const disponible = computed(() => demostracion.value || servicio.value.disponible)
const errorCarga = computed(() => {
  if (!disponible.value) return { tipo: 'disponibilidad', claveMensaje: `${prefijo.value}.noDisponible` }
  if (recurso.registro.value?.cotizacion && !puedeGestionarCompromiso(propiedades.recurso)) {
    return { tipo: 'autorizacion', claveMensaje: 'errores.api.accesoDenegado' }
  }
  return recurso.errorConsulta.value
})
const campoFecha = computed(() => esSeguimiento.value ? 'fechaHoraProgramada' : 'fechaHora')

watch([() => ruta.params.id, () => sesion.contextoEmpresarial.value], ([id]) => {
  if (propiedades.modo === 'editar' && disponible.value && id) void recurso.iniciarEdicion(id).catch(() => {})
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
  if (bloquearCreacion.value || (recurso.registro.value?.cotizacion && !puedeGestionarCompromiso(propiedades.recurso))) return
  const respuesta = await recurso.guardar()
  const confirmado = respuesta?.datos
  if (confirmado?.id) await router.push({ name: `${nombreRecurso.value}-detalle`, params: { id: propiedades.modo === 'crear' ? confirmado.id : ruta.params.id } })
}
function salir() { void router.push({ name: esSeguimiento.value ? 'crm-seguimientos' : 'crm-actividades' }) }
</script>

<template>
  <PaginaCreacion v-if="modo === 'crear'" :clave-titulo="`${prefijo}.crear.titulo`" :configuracion="configuracion" :formulario="recurso.formulario" :proteccion="proteccion" :error-guardado="recurso.errorGuardado.value"
    :error-carga="errorVinculo" :cargando="cargandoVinculo" :acciones="{ guardar: { deshabilitado: bloquearCreacion } }"
    @guardar="guardar" @salir="salir" @restablecer="recurso.restablecer">
    <template #encabezado>
      <p v-if="demostracion" class="crm-demostracion" role="status">{{ t('crm.empresas.demostracion') }}</p>
      <p v-if="vinculo?.cotizacion">{{ t('crm.compromisosCotizacion.folio') }}: {{ vinculo.cotizacion.folio ?? vinculo.cotizacion.id }}</p>
      <p v-if="vinculo?.origen">{{ t('crm.compromisosCotizacion.llamadaOrigen') }}: {{ vinculo.origen.asunto }}</p>
    </template>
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
