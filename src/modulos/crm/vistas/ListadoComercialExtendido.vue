<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import PaginaListado from '@/compartido/componentes/crud/PaginaListado.vue'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import ControlPermiso from '@/compartido/componentes/seguridad/ControlPermiso.vue'
import FiltrosBase from '@/compartido/componentes/filtros/FiltrosBase.vue'
import PaginacionBase from '@/compartido/componentes/paginacion/PaginacionBase.vue'
import { useFormatosRegionales } from '@/compartido/composables/useFormatosRegionales'
import { useEstadoCrm, autorizacionEscrituraDemostracionCrm } from '../composables/useEstadoCrm'
import { puedeGestionarCompromiso } from '../servicios/contexto-compromiso-cotizacion'
import { useSeguimientos } from '../composables/useSeguimientos'
import { useActividades } from '../composables/useActividades'
import { servicioSeguimientos, servicioActividades } from '../servicios'
import { seguimientosListado } from '../configuraciones/seguimientos-listado.configuracion'
import { actividadesListado } from '../configuraciones/actividades-listado.configuracion'
import { seguimientosFiltros } from '../configuraciones/seguimientos-filtros.configuracion'
import { actividadesFiltros } from '../configuraciones/actividades-filtros.configuracion'

const propiedades = defineProps({ recurso: { type: String, required: true }, cotizacion: { type: Object, default: null } })
const router = useRouter()
const { t } = useI18n({ useScope: 'global' })
const formatos = useFormatosRegionales()
const { demostracion } = useEstadoCrm()
const esSeguimiento = computed(() => propiedades.recurso === 'seguimientos')
const prefijo = computed(() => esSeguimiento.value ? 'crm.seguimientos' : 'crm.actividades')
const servicio = computed(() => esSeguimiento.value ? servicioSeguimientos : servicioActividades)
const disponible = computed(() => demostracion.value || servicio.value.disponible)
const columnas = computed(() => esSeguimiento.value ? seguimientosListado.columnas : actividadesListado.columnas)
const filtrosConfigurados = computed(() => esSeguimiento.value ? seguimientosFiltros : actividadesFiltros)
const consulta = esSeguimiento.value
  ? useSeguimientos({ cotizacionId: propiedades.cotizacion?.id, filtros: seguimientosFiltros, camposPermitidos: ['asunto', 'descripcion'], busqueda: { debounce: true, intervalo: 350 } })
  : useActividades({ filtros: actividadesFiltros, camposPermitidos: ['asunto', 'descripcion'], busqueda: { debounce: true, intervalo: 350 } })
const filtrosAbiertos = ref(false)
const tabla = computed(() => ({
  registros: consulta.coleccion.registros.value,
  columnas: columnas.value,
  cargando: consulta.coleccion.cargando.value,
  estado: disponible.value ? consulta.coleccion.estado.value : 'error',
  error: consulta.coleccion.error.value,
  permitirReintentar: disponible.value,
  ordenamiento: consulta.ordenamiento.ordenamiento.value,
}))
const configuracionFiltros = computed(() => Object.fromEntries(filtrosConfigurados.value.map(({ identificador }) => [identificador, { claveTitulo: `${prefijo.value}.campos.${identificador}` }])))
function cargar() { if (disponible.value) void consulta.cargar().catch(() => {}) }
function buscar(evento) { consulta.busqueda.establecerTermino(evento.target.value) }
function abrirDetalle(id) { void router.push({ name: esSeguimiento.value ? 'crm-seguimiento-detalle' : 'crm-actividad-detalle', params: { id } }) }
function abrirCrear() { void router.push({ name: esSeguimiento.value ? 'crm-seguimiento-crear' : 'crm-actividad-crear', query: propiedades.cotizacion ? { cotizacion: propiedades.cotizacion.id } : {} }) }
function abrirRecursoRelacionado() { void router.push({ name: esSeguimiento.value ? 'crm-actividades' : 'crm-seguimientos' }) }
function presentarReferencia(valor) { return valor && typeof valor === 'object' ? valor.nombre ?? valor.id : valor ?? '—' }
function presentarFecha(valor) { return valor ? formatos.formatearFechaHora(valor) : '—' }
onMounted(cargar)
watch(consulta.busqueda.terminoAplicado, cargar)
</script>

<template>
  <PaginaListado :clave-titulo="cotizacion ? `crm.compromisosCotizacion.${recurso}` : `${prefijo}.titulo`" :descripcion="cotizacion ? String(cotizacion.folio ?? cotizacion.id) : undefined" :tabla="tabla" @cambiar-ordenamiento="consulta.cambiarOrdenamiento($event); cargar()" @reintentar="cargar">
    <template #acciones>
      <RouterLink v-if="cotizacion" :to="{ name: 'crm-cotizacion-detalle', params: { id: cotizacion.id } }">{{ t('crm.cotizaciones.detalle') }}</RouterLink>
      <span v-if="demostracion" class="crm-demostracion" role="status">{{ t('crm.empresas.demostracion') }}</span>
      <ControlPermiso v-if="demostracion && (!cotizacion || puedeGestionarCompromiso(recurso))" v-bind="autorizacionEscrituraDemostracionCrm"><template #default><BotonBase :etiqueta="t(`${prefijo}.crear.accion`)" icono="agregar" @click="abrirCrear" /></template></ControlPermiso>
      <BotonBase v-if="esSeguimiento" :etiqueta="t('crm.seguimientos.abrirAgenda')" icono="calendario" variante="secundario" @click="router.push({ name: 'crm-seguimientos-agenda' })" />
      <BotonBase :etiqueta="t(esSeguimiento ? 'crm.secciones.actividades.titulo' : 'crm.secciones.seguimientos.titulo')" variante="secundario" @click="abrirRecursoRelacionado" />
      <BotonBase :etiqueta="t('acciones.actualizar')" icono="actualizar" variante="secundario" @click="cargar" />
      <BotonBase :etiqueta="t('filtros.titulo')" icono="filtrar" variante="secundario" apariencia="contorno" :aria-expanded="filtrosAbiertos" @click="filtrosAbiertos = !filtrosAbiertos" />
    </template>
    <template #filtros>
      <label class="busqueda-comercial-extendida">{{ t(`${prefijo}.buscar`) }}<input type="search" :value="consulta.busqueda.termino.value" @input="buscar"></label>
      <FiltrosBase v-model:abierto="filtrosAbiertos" :modelo="consulta.filtros" :configuraciones="configuracionFiltros" @aplicar="cargar" />
    </template>
    <template #celda-relacion="{ registro }">{{ presentarReferencia(registro.empresa) !== '—' ? presentarReferencia(registro.empresa) : presentarReferencia(registro.cliente) !== '—' ? presentarReferencia(registro.cliente) : presentarReferencia(registro.prospecto) }}</template>
    <template #celda-asunto="{ registro }">{{ registro.asunto }}<small v-if="registro.cotizacion"> · {{ registro.cotizacion.folio ?? registro.cotizacion.id }}</small></template>
    <template #celda-tipo="{ registro }">{{ t(`${prefijo}.tipos.${registro.tipo}`) }}</template>
    <template #celda-fecha="{ registro }">{{ presentarFecha(registro.fechaHoraProgramada ?? registro.fechaHora) }}</template>
    <template #celda-prioridad="{ registro }">{{ t(`crm.seguimientos.prioridades.${registro.prioridad}`) }}</template>
    <template #celda-estado="{ registro }">{{ t(`${prefijo}.estados.${registro.estado}`) }}</template>
    <template #celda-resultado="{ registro }">{{ registro.resultado ? t(`${prefijo}.resultados.${registro.resultado}`) : '—' }}</template>
    <template #acciones-registro="{ identificador }"><BotonBase :etiqueta="t(`${prefijo}.detalle.accion`)" variante="secundario" apariencia="texto" @click="abrirDetalle(identificador)" /></template>
    <template #vacio><p>{{ disponible ? t(`${prefijo}.sinRegistros`) : t(`${prefijo}.noDisponible`) }}</p></template>
    <template #error><p role="alert">{{ disponible ? t(`${prefijo}.errorConsulta`) : t(`${prefijo}.noDisponible`) }}</p></template>
    <template #paginacion><PaginacionBase :modelo="consulta.paginacion" :deshabilitado="consulta.coleccion.cargando.value" @cambiar="cargar" /></template>
  </PaginaListado>
</template>

<style scoped>
.crm-demostracion { align-self: center; padding: .25rem .5rem; border-radius: var(--erp-radio-sm); background: var(--erp-color-superficie-secundaria); font-size: var(--erp-texto-sm); }
.busqueda-comercial-extendida { display: grid; gap: var(--erp-espacio-1); max-width: 32rem; }
.busqueda-comercial-extendida input { min-height: var(--erp-altura-campo); padding-inline: var(--erp-espacio-3); border: 1px solid var(--erp-color-borde-control); border-radius: var(--erp-radio-md); background: var(--erp-color-superficie); color: var(--erp-color-texto); }
</style>
