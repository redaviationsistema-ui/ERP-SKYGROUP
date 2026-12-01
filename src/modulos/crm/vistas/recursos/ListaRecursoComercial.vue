<script setup>
import { useCatalogoLineasSolicitud } from '../../composables/useCatalogoLineasSolicitud'
import { configurarFiltroLinea } from '../../configuraciones/clasificacion-comercial.configuracion'
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import PaginaListado from '@/compartido/componentes/crud/PaginaListado.vue'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import ControlPermiso from '@/compartido/componentes/seguridad/ControlPermiso.vue'
import PaginacionBase from '@/compartido/componentes/paginacion/PaginacionBase.vue'
import FiltrosBase from '@/compartido/componentes/filtros/FiltrosBase.vue'
import { useClientes } from '../../composables/useClientes'
import { useContactos } from '../../composables/useContactos'
import { useProspectos } from '../../composables/useProspectos'
import { useOportunidades } from '../../composables/useOportunidades'
import { useEstadoCrm, autorizacionEscrituraDemostracionCrm } from '../../composables/useEstadoCrm'
import { clientesListado } from '../../configuraciones/clientes-listado.configuracion'
import { clientesFiltros } from '../../configuraciones/clientes-filtros.configuracion'
import { contactosListado } from '../../configuraciones/contactos-listado.configuracion'
import { contactosFiltros } from '../../configuraciones/contactos-filtros.configuracion'
import { prospectosListado } from '../../configuraciones/prospectos-listado.configuracion'
import { prospectosFiltros } from '../../configuraciones/prospectos-filtros.configuracion'
import { oportunidadesListado } from '../../configuraciones/oportunidades-listado.configuracion'
import { oportunidadesFiltros } from '../../configuraciones/oportunidades-filtros.configuracion'
import { servicioClientes, servicioContactos, servicioProspectos, servicioOportunidades } from '../../servicios'
import { useFormatosRegionales } from '@/compartido/composables/useFormatosRegionales'
import { presentarPresupuesto } from '../../utilidades/presentarPresupuesto'

const propiedades = defineProps({ recurso: { type: String, required: true } })
const router = useRouter()
const { t } = useI18n()
const formatos = useFormatosRegionales()
const { demostracion } = useEstadoCrm()
const filtrosAbiertos = ref(false)
const esCliente = propiedades.recurso === 'clientes'
const esProspecto = propiedades.recurso === 'prospectos'
const esOportunidad = propiedades.recurso === 'oportunidades'
const catalogo = useCatalogoLineasSolicitud({ incluirInactivas: true, habilitado: esProspecto || esOportunidad })
const entidad = esCliente ? 'cliente' : esProspecto ? 'prospecto' : esOportunidad ? 'oportunidad' : 'contacto'
const titulo = `crm.${propiedades.recurso}.titulo`
const listado = esCliente ? clientesListado : esProspecto ? prospectosListado : esOportunidad ? oportunidadesListado : contactosListado
const definicionesFiltros = esCliente ? clientesFiltros : esProspecto ? prospectosFiltros : esOportunidad ? oportunidadesFiltros : contactosFiltros
const nombresFiltro = Object.fromEntries(definicionesFiltros.map(({ identificador }) => [identificador, `crm.${propiedades.recurso}.campos.${({ tipoCliente: 'tipo', categoriaComercial: 'categoria', categoriaInteres: 'categoria', contactoPrincipal: 'principal', origenComercial: 'origen', calificacionComercial: 'calificacion' })[identificador] ?? identificador}`]))
const consulta = esCliente
  ? useClientes({ filtros: definicionesFiltros, camposPermitidos: ['tipoCliente', 'nombre', 'razonSocial', 'pais', 'estado'], busqueda: { debounce: true, intervalo: 350 } })
  : esProspecto
    ? useProspectos({ filtros: definicionesFiltros, camposPermitidos: ['nombre', 'estado', 'origenComercial', 'lineaNegocioId'], busqueda: { debounce: true, intervalo: 350 } })
    : esOportunidad
      ? useOportunidades({ filtros: definicionesFiltros, camposPermitidos: ['titulo', 'estado', 'etapaComercial', 'lineaNegocioId'], busqueda: { debounce: true, intervalo: 350 } })
      : useContactos({ filtros: definicionesFiltros, camposPermitidos: ['nombre', 'apellidos', 'estado'], busqueda: { debounce: true, intervalo: 350 } })
const configuracionesFiltros = computed(() => ({
  ...Object.fromEntries(Object.entries(nombresFiltro).map(([id, claveTitulo]) => [id, { claveTitulo }])),
  ...(esProspecto || esOportunidad ? { lineaNegocioId: configurarFiltroLinea(catalogo.lineas.value) } : {}),
}))
const registros = computed(() => consulta.coleccion.registros.value)
const servicio = esCliente ? servicioClientes : esProspecto ? servicioProspectos : esOportunidad ? servicioOportunidades : servicioContactos
const disponible = computed(() => demostracion.value || servicio.disponible)
const errorListado = computed(() => !demostracion.value && !disponible.value ? { tipo: 'disponibilidad', claveMensaje: 'crm.errores.servicioNoDisponible' } : consulta.coleccion.error.value)
const tabla = computed(() => ({ registros: registros.value, columnas: listado.columnas, cargando: consulta.coleccion.cargando.value, estado: errorListado.value && !consulta.coleccion.error.value ? 'error' : consulta.coleccion.estado.value, error: errorListado.value, permitirReintentar: disponible.value, ordenamiento: consulta.ordenamiento.ordenamiento.value }))
function cargar() { if (disponible.value) void consulta.cargar().catch(() => {}) }
function buscar(evento) { consulta.busqueda.establecerTermino(evento.target.value) }
function detalle(id) { void router.push({ name: `crm-${entidad}-detalle`, params: { id } }) }
function crear() { void router.push({ name: `crm-${entidad}-crear` }) }
function editar(id) { void router.push({ name: `crm-${entidad}-editar`, params: { id } }) }
function etiquetaCatalogo(valor) { return valor && typeof valor === 'object' ? valor.nombre ?? String(valor.id) : valor ?? '—' }
function presentarProbabilidad(valor) { return valor == null ? '—' : `${formatos.formatearNumero(valor)} %` }
onMounted(cargar)
watch(consulta.busqueda.terminoAplicado, cargar)
</script>

<template>
  <PaginaListado :clave-titulo="titulo" :tabla="tabla" @cambiar-ordenamiento="consulta.cambiarOrdenamiento($event); cargar()" @reintentar="cargar">
    <template #acciones>
      <span v-if="demostracion" class="aviso-demostracion" role="status">{{ t('crm.empresas.demostracion') }}</span>
      <ControlPermiso v-if="demostracion" v-bind="autorizacionEscrituraDemostracionCrm"><template #default><BotonBase :etiqueta="t(`crm.${recurso}.crear.accion`)" icono="agregar" @click="crear" /></template></ControlPermiso>
      <BotonBase v-if="esOportunidad" :etiqueta="t('crm.pipeline.abrir')" variante="secundario" apariencia="contorno" @click="router.push({ name: 'crm-pipeline' })" />
      <BotonBase :etiqueta="t('acciones.actualizar')" icono="actualizar" variante="secundario" @click="cargar" />
      <BotonBase :etiqueta="t('filtros.titulo')" icono="filtrar" variante="secundario" apariencia="contorno" :aria-expanded="filtrosAbiertos" @click="filtrosAbiertos = !filtrosAbiertos" />
    </template>
    <template #filtros>
      <label class="busqueda-comercial">{{ t(`crm.${recurso}.buscar`) }}<input type="search" :value="consulta.busqueda.termino.value" @input="buscar"></label>
      <FiltrosBase v-model:abierto="filtrosAbiertos" :modelo="consulta.filtros" :configuraciones="configuracionesFiltros" @aplicar="cargar" />
    </template>
    <template #acciones-registro="{ identificador }">
      <BotonBase :etiqueta="t(`crm.${recurso}.detalle.accion`)" variante="secundario" apariencia="texto" @click="detalle(identificador)" />
      <ControlPermiso v-if="demostracion" v-bind="autorizacionEscrituraDemostracionCrm"><template #default><BotonBase :etiqueta="t(`crm.${recurso}.editar.accion`)" variante="secundario" apariencia="texto" @click="editar(identificador)" /></template></ControlPermiso>
    </template>
    <template #celda-empresa="{ registro }">{{ registro.empresa?.nombre ?? registro.empresaComercial?.nombre ?? registro.empresa?.id ?? registro.empresaComercial?.id ?? '—' }}</template>
    <template #celda-cliente="{ registro }">{{ registro.cliente?.nombre ?? registro.cliente?.id ?? '—' }}</template>
    <template #celda-presupuesto="{ registro }">{{ presentarPresupuesto(registro.presupuestoEstimado, formatos.idioma.value) }}</template>
    <template #celda-importe="{ registro }">{{ presentarPresupuesto(registro.importeEstimado, formatos.idioma.value) }}</template>
    <template #celda-lineaNegocio="{ registro }">{{ catalogo.nombreLinea(registro.lineaNegocioId) ?? t('crm.clasificacion.sinLinea') }}</template>
    <template #celda-categoria="{ registro }">{{ etiquetaCatalogo(registro.categoriaComercial ?? registro.categoriaInteres) }}</template>
    <template #celda-calificacion="{ registro }">{{ etiquetaCatalogo(registro.calificacionComercial) }}</template>
    <template #celda-estado="{ registro }">{{ etiquetaCatalogo(registro.estado) }}</template>
    <template #celda-ejecutivo="{ registro }">{{ etiquetaCatalogo(registro.ejecutivoResponsable ?? registro.ejecutivoAsignado) }}</template>
    <template #celda-seguimiento="{ registro }">{{ registro.fechaProximoSeguimiento ? formatos.formatearFecha(registro.fechaProximoSeguimiento) : '—' }}</template>
    <template #celda-titulo="{ registro }">{{ registro.titulo }}</template>
    <template #celda-prospecto="{ registro }">{{ etiquetaCatalogo(registro.prospecto) }}</template>
    <template #celda-etapa="{ registro }">{{ etiquetaCatalogo(registro.etapaComercial) }}</template>
    <template #celda-probabilidad="{ registro }">{{ presentarProbabilidad(registro.probabilidad) }}</template>
    <template #celda-cierre="{ registro }">{{ registro.fechaEstimadaCierre ? formatos.formatearFecha(registro.fechaEstimadaCierre) : '—' }}</template>
    <template #vacio><p>{{ disponible ? t(`crm.${recurso}.sinRegistros`) : t(`crm.${recurso}.noDisponible`) }}</p></template>
    <template #error><p role="alert">{{ disponible ? t(`crm.${recurso}.errorConsulta`) : t(`crm.${recurso}.noDisponible`) }}</p><BotonBase v-if="disponible" :etiqueta="t('acciones.reintentar')" @click="cargar" /></template>
    <template #paginacion><PaginacionBase :modelo="consulta.paginacion" :deshabilitado="consulta.coleccion.cargando.value" @cambiar="cargar" /></template>
  </PaginaListado>
</template>

<style scoped>
.aviso-demostracion { align-self: center; padding: .25rem .5rem; border-radius: var(--erp-radio-sm); background: var(--erp-color-superficie-secundaria); font-size: var(--erp-texto-sm); }
.busqueda-comercial { display: grid; gap: var(--erp-espacio-1); max-width: 32rem; }
.busqueda-comercial input { min-height: var(--erp-altura-campo); padding-inline: var(--erp-espacio-3); border: 1px solid var(--erp-color-borde-control); border-radius: var(--erp-radio-md); background: var(--erp-color-superficie); color: var(--erp-color-texto); }
</style>
