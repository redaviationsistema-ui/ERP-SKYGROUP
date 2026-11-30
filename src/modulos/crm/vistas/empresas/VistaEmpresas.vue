<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import PaginaListado from '@/compartido/componentes/crud/PaginaListado.vue'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import ControlPermiso from '@/compartido/componentes/seguridad/ControlPermiso.vue'
import PaginacionBase from '@/compartido/componentes/paginacion/PaginacionBase.vue'
import FiltrosBase from '@/compartido/componentes/filtros/FiltrosBase.vue'
import { useEmpresas } from '../../composables/useEmpresas'
import { empresasListado } from '../../configuraciones/empresas-listado.configuracion'
import { empresasFiltros } from '../../configuraciones/empresas-filtros.configuracion'
import { useEstadoEmpresas, autorizacionEscrituraDemostracion } from './comun'

const router = useRouter()
const { t } = useI18n()
const { demostracion, disponible } = useEstadoEmpresas()
const filtrosAbiertos = ref(false)
const consulta = useEmpresas({ filtros: empresasFiltros, camposPermitidos: ['razonSocial', 'nombreComercial', 'pais', 'estado'], busqueda: { debounce: true, intervalo: 350 } })
const registros = computed(() => consulta.coleccion.registros.value)
const estado = computed(() => consulta.coleccion.estado.value)
const errorListado = computed(() => !disponible.value ? { tipo: 'disponibilidad', claveMensaje: 'crm.empresas.noDisponible' } : consulta.coleccion.error.value)
const tabla = computed(() => ({ registros: registros.value, columnas: empresasListado.columnas, cargando: consulta.coleccion.cargando.value, estado: !disponible.value ? 'error' : estado.value, error: errorListado.value, permitirReintentar: disponible.value, ordenamiento: consulta.ordenamiento.ordenamiento.value }))
function cargar() { if (disponible.value) void consulta.cargar().catch(() => {}) }
function buscar(evento) { consulta.busqueda.establecerTermino(evento.target.value) }
onMounted(cargar)
watch(consulta.busqueda.terminoAplicado, cargar)
</script>

<template>
  <PaginaListado clave-titulo="crm.empresas.titulo" :tabla="tabla" @cambiar-ordenamiento="consulta.cambiarOrdenamiento($event); cargar()" @reintentar="cargar">
    <template #acciones>
      <span v-if="demostracion" class="crm-demostracion" role="status">{{ t('crm.empresas.demostracion') }}</span>
      <ControlPermiso v-if="demostracion" v-bind="autorizacionEscrituraDemostracion"><template #default><BotonBase :etiqueta="t('crm.empresas.crear.accion')" icono="agregar" @click="router.push({ name: 'crm-empresa-crear' })" /></template></ControlPermiso>
      <BotonBase :etiqueta="t('acciones.actualizar')" icono="actualizar" variante="secundario" @click="cargar" />
      <BotonBase :etiqueta="t('filtros.titulo')" icono="filtrar" variante="secundario" apariencia="contorno" :aria-expanded="filtrosAbiertos" @click="filtrosAbiertos = !filtrosAbiertos" />
    </template>
    <template #filtros>
      <label class="crm-empresas__busqueda">{{ t('crm.empresas.buscar') }}<input type="search" :value="consulta.busqueda.termino.value" @input="buscar"></label>
      <FiltrosBase v-model:abierto="filtrosAbiertos" :modelo="consulta.filtros" :configuraciones="{ estado: { claveTitulo: 'crm.empresas.campos.estado' }, pais: { claveTitulo: 'crm.empresas.campos.pais' }, sector: { claveTitulo: 'crm.empresas.campos.sector' } }" @aplicar="cargar" />
    </template>
    <template #acciones-registro="{ identificador }">
      <BotonBase :etiqueta="t('crm.empresas.detalle.accion')" variante="secundario" apariencia="texto" @click="router.push({ name: 'crm-empresa-detalle', params: { id: identificador } })" />
      <ControlPermiso v-if="demostracion" v-bind="autorizacionEscrituraDemostracion"><template #default><BotonBase :etiqueta="t('crm.empresas.editar.accion')" variante="secundario" apariencia="texto" @click="router.push({ name: 'crm-empresa-editar', params: { id: identificador } })" /></template></ControlPermiso>
    </template>
    <template #vacio><p>{{ disponible ? t('crm.empresas.sinRegistros') : t('crm.empresas.noDisponible') }}</p></template>
    <template #error><p role="alert">{{ disponible ? t('crm.empresas.errorConsulta') : t('crm.empresas.noDisponible') }}</p><BotonBase v-if="disponible" :etiqueta="t('acciones.reintentar')" @click="cargar" /></template>
    <template #paginacion><PaginacionBase :modelo="consulta.paginacion" :deshabilitado="consulta.coleccion.cargando.value" @cambiar="cargar" /></template>
  </PaginaListado>
</template>

<style scoped>
.crm-demostracion { align-self: center; padding: .25rem .5rem; border-radius: var(--erp-radio-sm); background: var(--erp-color-superficie-secundaria); color: var(--erp-color-texto); font-size: var(--erp-texto-sm); }
.crm-empresas__busqueda { display: grid; gap: var(--erp-espacio-1); max-width: 32rem; }
.crm-empresas__busqueda input { min-height: var(--erp-altura-campo); padding-inline: var(--erp-espacio-3); border: 1px solid var(--erp-color-borde-control); border-radius: var(--erp-radio-md); background: var(--erp-color-superficie); color: var(--erp-color-texto); }
</style>
