<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import ControlPermiso from '@/compartido/componentes/seguridad/ControlPermiso.vue'
import FiltrosBase from '@/compartido/componentes/filtros/FiltrosBase.vue'
import PaginacionBase from '@/compartido/componentes/paginacion/PaginacionBase.vue'
import PaginaListado from '@/compartido/componentes/crud/PaginaListado.vue'
import { servicioLineasNegocio } from '../../servicios'
import { useLineasNegocio } from '../../composables/useLineasNegocio'
import { useEstadoCrm } from '../../composables/useEstadoCrm'
import { PERMISOS_LINEAS_NEGOCIO, lineasNegocioFiltros, lineasNegocioListado } from '../../configuraciones/lineas-negocio.configuracion'

const router = useRouter()
const { t } = useI18n()
const { demostracion } = useEstadoCrm()
const disponible = computed(() => demostracion.value || servicioLineasNegocio.disponible)
const filtrosAbiertos = ref(false)
const consulta = useLineasNegocio({
  filtros: lineasNegocioFiltros,
  camposPermitidos: ['codigo', 'nombre', 'grupo', 'orden'],
  busqueda: { debounce: true, intervalo: 300 },
})
const registros = computed(() => consulta.coleccion.registros.value)
const errorListado = computed(() => !disponible.value
  ? { tipo: 'disponibilidad', claveMensaje: 'crm.lineasNegocio.noDisponible' }
  : consulta.coleccion.error.value)
const tabla = computed(() => ({
  registros: registros.value,
  columnas: lineasNegocioListado.columnas,
  cargando: consulta.coleccion.cargando.value,
  estado: !disponible.value ? 'error' : consulta.coleccion.estado.value,
  error: errorListado.value,
  permitirReintentar: disponible.value,
  ordenamiento: consulta.ordenamiento.ordenamiento.value,
}))

function cargar() { if (disponible.value) void consulta.cargar().catch(() => {}) }
function buscar(evento) { consulta.busqueda.establecerTermino(evento.target.value) }
function abrirDetalle(id) { void router.push({ name: 'crm-linea-negocio-detalle', params: { id } }) }
function editar(id) { void router.push({ name: 'crm-linea-negocio-editar', params: { id } }) }
function mostrarActivo(registro) { return registro.activo ? t('crm.lineasNegocio.estadoActivo') : t('crm.lineasNegocio.estadoInactivo') }

onMounted(cargar)
watch(consulta.busqueda.terminoAplicado, cargar)
</script>

<template>
  <PaginaListado
    clave-titulo="crm.lineasNegocio.titulo"
    descripcion="crm.lineasNegocio.descripcion"
    icono="modulos.crm"
    :tabla="tabla"
    @cambiar-ordenamiento="consulta.cambiarOrdenamiento($event); cargar()"
    @reintentar="cargar"
  >
    <template #acciones>
      <span v-if="demostracion" class="lineas-negocio__demo" role="status">{{ t('crm.empresas.demostracion') }}</span>
      <ControlPermiso :permiso="PERMISOS_LINEAS_NEGOCIO.crear" alcance-empresarial="empresa" requiere-contexto-empresarial>
        <template #default><BotonBase :etiqueta="t('crm.lineasNegocio.crear.accion')" icono="agregar" :deshabilitado="!disponible" @click="router.push({ name: 'crm-linea-negocio-crear' })" /></template>
      </ControlPermiso>
      <BotonBase :etiqueta="t('acciones.actualizar')" icono="actualizar" variante="secundario" :deshabilitado="!disponible" @click="cargar" />
      <BotonBase :etiqueta="t('filtros.titulo')" icono="filtrar" variante="secundario" apariencia="contorno" :aria-expanded="filtrosAbiertos" @click="filtrosAbiertos = !filtrosAbiertos" />
    </template>
    <template #filtros>
      <label class="lineas-negocio__busqueda">{{ t('crm.lineasNegocio.buscar') }}<input type="search" :value="consulta.busqueda.termino.value" @input="buscar"></label>
      <FiltrosBase
        v-model:abierto="filtrosAbiertos"
        :modelo="consulta.filtros"
        :configuraciones="{ grupo: { claveTitulo: 'crm.lineasNegocio.campos.grupo' }, activo: { claveTitulo: 'crm.lineasNegocio.campos.activo' } }"
        :deshabilitado="!disponible || consulta.coleccion.cargando.value"
        @aplicar="cargar"
      />
    </template>
    <template #celda-activo="{ registro }"><span :data-testid="`linea-negocio-estado-${registro.id}`">{{ mostrarActivo(registro) }}</span></template>
    <template #acciones-registro="{ identificador }">
      <BotonBase :etiqueta="t('crm.lineasNegocio.detalle.accion')" variante="secundario" apariencia="texto" @click="abrirDetalle(identificador)" />
      <ControlPermiso :permiso="PERMISOS_LINEAS_NEGOCIO.editar" alcance-empresarial="empresa" requiere-contexto-empresarial>
        <template #default><BotonBase :etiqueta="t('crm.lineasNegocio.editar.accion')" variante="secundario" apariencia="texto" :deshabilitado="!disponible" @click="editar(identificador)" /></template>
      </ControlPermiso>
    </template>
    <template #vacio><p>{{ disponible ? t('crm.lineasNegocio.sinRegistros') : t('crm.lineasNegocio.noDisponible') }}</p></template>
    <template #error><p role="alert">{{ disponible ? t('crm.lineasNegocio.errorConsulta') : t('crm.lineasNegocio.noDisponible') }}</p><BotonBase v-if="disponible" :etiqueta="t('acciones.reintentar')" @click="cargar" /></template>
    <template #paginacion><PaginacionBase :modelo="consulta.paginacion" :deshabilitado="!disponible || consulta.coleccion.cargando.value" @cambiar="cargar" /></template>
  </PaginaListado>
</template>

<style scoped>
.lineas-negocio__demo { align-self: center; padding: var(--erp-espacio-1) var(--erp-espacio-2); border-radius: var(--erp-radio-sm); background: var(--erp-color-superficie-secundaria); color: var(--erp-color-texto); font-size: var(--erp-texto-sm); }
.lineas-negocio__busqueda { display: grid; gap: var(--erp-espacio-1); max-width: 32rem; }
.lineas-negocio__busqueda input { min-height: var(--erp-altura-campo); padding-inline: var(--erp-espacio-3); border: 1px solid var(--erp-color-borde-control); border-radius: var(--erp-radio-md); background: var(--erp-color-superficie); color: var(--erp-color-texto); }
</style>
