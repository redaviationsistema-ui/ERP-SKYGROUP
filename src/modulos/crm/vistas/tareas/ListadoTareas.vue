<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import PaginaListado from '@/compartido/componentes/crud/PaginaListado.vue'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import ControlPermiso from '@/compartido/componentes/seguridad/ControlPermiso.vue'
import FiltrosBase from '@/compartido/componentes/filtros/FiltrosBase.vue'
import PaginacionBase from '@/compartido/componentes/paginacion/PaginacionBase.vue'
import { useConsultaRecurso } from '@/compartido/composables/useConsultaRecurso'
import { useFormatosRegionales } from '@/compartido/composables/useFormatosRegionales'
import { useEstadoCrm, autorizacionEscrituraDemostracionCrm } from '../../composables/useEstadoCrm'
import { tareasListado } from '../../configuraciones/tareas-listado.configuracion'
import { tareasFiltros } from '../../configuraciones/tareas-filtros.configuracion'
import { tareaVencida } from '../../configuraciones/tareas.configuracion'
import { puedeGestionarCompromiso } from '../../servicios/contexto-compromiso-cotizacion'
import { servicioTareas } from '../../servicios/tareas.servicio'

const propiedades = defineProps({ misTareas: Boolean, cotizacion: { type: Object, default: null } })
const router = useRouter()
const { t } = useI18n({ useScope: 'global' })
const formatos = useFormatosRegionales()
const { demostracion, sesion } = useEstadoCrm()
const servicioConsulta = propiedades.misTareas ? { ...servicioTareas, listar: (parametros, opciones) => servicioTareas.consultarMias(parametros, opciones) } : { ...servicioTareas, listar: (parametros, opciones) => servicioTareas.listar({
  ...parametros, ...(propiedades.cotizacion ? { filter: { ...parametros.filter, 'cotizacion.id': propiedades.cotizacion.id } } : {}),
}, opciones) }
const consulta = useConsultaRecurso(servicioConsulta, { filtros: tareasFiltros, camposPermitidos: ['titulo', 'descripcion'], porPagina: 10, tamanosPermitidos: [10, 25, 50], busqueda: { debounce: true, intervalo: 350 }, cargaAutomatica: false })
const filtrosAbiertos = ref(false)
const opcionesResponsables = ref([])
const prefijoTitulo = computed(() => propiedades.cotizacion ? 'crm.compromisosCotizacion.tareas' : propiedades.misTareas ? 'crm.tareas.misTareas.titulo' : 'crm.tareas.titulo')
const tabla = computed(() => ({
  registros: consulta.coleccion.registros.value,
  columnas: tareasListado.columnas,
  cargando: consulta.coleccion.cargando.value,
  estado: !disponible.value ? 'error' : consulta.coleccion.estado.value,
  error: consulta.coleccion.error.value,
  permitirReintentar: disponible.value,
  ordenamiento: consulta.ordenamiento.ordenamiento.value,
}))
const disponible = computed(() => demostracion.value || servicioTareas.disponible)
const configuracionFiltros = computed(() => Object.fromEntries(tareasFiltros.map(({ identificador }) => [identificador, { claveTitulo: `crm.tareas.campos.${identificador === 'responsable' ? 'responsableAsignado' : identificador}`, ...(identificador === 'responsable' ? { opciones: opcionesResponsables.value.map(({ id, nombre }) => ({ valor: id, etiqueta: nombre })) } : {}) }])))
function cargar() { if (disponible.value) void consulta.recargar().catch(() => {}) }
function abrirDetalle(id) { void router.push({ name: 'crm-tarea-detalle', params: { id } }) }
function fecha(valor) { return valor ? formatos.formatearFechaHora(valor) : '—' }
function referencia(valor) { return valor && typeof valor === 'object' ? valor.nombre ?? valor.id : valor ?? '—' }
onMounted(() => {
  cargar()
  if (demostracion.value) void servicioTareas.listarResponsables().then(({ datos }) => { opcionesResponsables.value = datos }).catch(() => { opcionesResponsables.value = [] })
})
watch(consulta.busqueda.terminoAplicado, cargar)
watch(() => [sesion.contextoEmpresarial.value?.empresaId, sesion.contextoEmpresarial.value?.sucursalId, sesion.usuarioActual.value?.id], () => {
  if (!disponible.value) return
  void cargar()
  if (demostracion.value) void servicioTareas.listarResponsables().then(({ datos }) => { opcionesResponsables.value = datos }).catch(() => { opcionesResponsables.value = [] })
}, { flush: 'post' })
</script>

<template>
  <PaginaListado :clave-titulo="prefijoTitulo" :tabla="tabla" :descripcion="cotizacion ? String(cotizacion.folio ?? cotizacion.id) : undefined" @cambiar-ordenamiento="consulta.cambiarOrdenamiento($event); cargar()" @reintentar="cargar">
    <template #acciones>
      <RouterLink v-if="cotizacion" :to="{ name: 'crm-cotizacion-detalle', params: { id: cotizacion.id } }">{{ t('crm.cotizaciones.detalle') }}</RouterLink>
      <span v-if="demostracion" class="crm-demostracion" role="status">{{ t('crm.empresas.demostracion') }}</span>
      <ControlPermiso v-if="demostracion && !misTareas && (!cotizacion || puedeGestionarCompromiso('tareas'))" v-bind="autorizacionEscrituraDemostracionCrm"><template #default><BotonBase :etiqueta="t('crm.tareas.crear.accion')" icono="agregar" @click="router.push({ name: 'crm-tarea-crear', query: cotizacion ? { cotizacion: cotizacion.id } : {} })" /></template></ControlPermiso>
      <BotonBase v-if="!misTareas" :etiqueta="t('crm.tareas.misTareas.accion')" variante="secundario" @click="router.push({ name: 'crm-tareas-mias' })" />
      <BotonBase v-else :etiqueta="t('crm.tareas.volverListado')" variante="secundario" @click="router.push({ name: 'crm-tareas' })" />
      <BotonBase v-if="demostracion && !misTareas" :etiqueta="t('crm.tareas.asignaciones.accion')" variante="secundario" @click="router.push({ name: 'crm-tareas-asignaciones' })" />
      <BotonBase :etiqueta="t('acciones.actualizar')" icono="actualizar" variante="secundario" @click="cargar" />
      <BotonBase :etiqueta="t('filtros.titulo')" icono="filtrar" variante="secundario" apariencia="contorno" :aria-expanded="filtrosAbiertos" @click="filtrosAbiertos = !filtrosAbiertos" />
    </template>
    <template #filtros>
      <label class="busqueda-tareas">{{ t('crm.tareas.buscar') }}<input type="search" :value="consulta.busqueda.termino.value" @input="consulta.busqueda.establecerTermino($event.target.value)"></label>
      <FiltrosBase v-model:abierto="filtrosAbiertos" :modelo="consulta.filtros" :configuraciones="configuracionFiltros" @aplicar="cargar" />
    </template>
    <template #celda-titulo="{ registro }">{{ registro.titulo }}<small v-if="registro.cotizacion"> · {{ registro.cotizacion.folio ?? registro.cotizacion.id }}</small></template>
    <template #celda-tipo="{ registro }">{{ t(`crm.tareas.tipos.${registro.tipo}`) }}</template>
    <template #celda-prioridad="{ registro }">{{ t(`crm.tareas.prioridades.${registro.prioridad}`) }}</template>
    <template #celda-venceEn="{ registro }"><span :data-vencida="tareaVencida(registro) || undefined">{{ fecha(registro.venceEn) }}</span><small v-if="tareaVencida(registro)" class="tarea-vencida">{{ t('crm.tareas.vencida') }}</small></template>
    <template #celda-relacion="{ registro }">{{ referencia(registro.empresa) !== '—' ? referencia(registro.empresa) : referencia(registro.cliente) !== '—' ? referencia(registro.cliente) : referencia(registro.prospecto) !== '—' ? referencia(registro.prospecto) : referencia(registro.oportunidad) }}</template>
    <template #celda-responsable="{ registro }">{{ referencia(registro.responsableAsignado) }}</template>
    <template #celda-estado="{ registro }">{{ t(`crm.tareas.estados.${registro.estado}`) }}</template>
    <template #acciones-registro="{ identificador }"><BotonBase :etiqueta="t('crm.tareas.detalle.accion')" variante="secundario" apariencia="texto" @click="abrirDetalle(identificador)" /></template>
    <template #vacio><p>{{ disponible ? t('crm.tareas.sinRegistros') : t('crm.tareas.noDisponible') }}</p></template>
    <template #error><p role="alert">{{ disponible ? t('crm.tareas.errorConsulta') : t('crm.tareas.noDisponible') }}</p></template>
    <template #paginacion><PaginacionBase :modelo="consulta.paginacion" :deshabilitado="consulta.coleccion.cargando.value" @cambiar="cargar" /></template>
  </PaginaListado>
</template>

<style scoped>
.crm-demostracion { align-self: center; padding: .25rem .5rem; border-radius: var(--erp-radio-sm); background: var(--erp-color-superficie-secundaria); font-size: var(--erp-texto-sm); }
.busqueda-tareas { display: grid; gap: var(--erp-espacio-1); max-width: 32rem; }
.busqueda-tareas input { min-height: var(--erp-altura-campo); padding-inline: var(--erp-espacio-3); border: 1px solid var(--erp-color-borde-control); border-radius: var(--erp-radio-md); background: var(--erp-color-superficie); color: var(--erp-color-texto); }
.tarea-vencida { display: block; color: var(--erp-color-advertencia); }
</style>
