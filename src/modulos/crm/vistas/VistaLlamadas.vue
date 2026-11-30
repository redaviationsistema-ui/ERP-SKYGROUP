<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import PaginaListado from '@/compartido/componentes/crud/PaginaListado.vue'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import ControlPermiso from '@/compartido/componentes/seguridad/ControlPermiso.vue'
import PaginacionBase from '@/compartido/componentes/paginacion/PaginacionBase.vue'
import FiltrosBase from '@/compartido/componentes/filtros/FiltrosBase.vue'
import { useFormatosRegionales } from '@/compartido/composables/useFormatosRegionales'
import { useEstadoCrm, autorizacionEscrituraDemostracionCrm } from '../composables/useEstadoCrm'
import { useLlamadas } from '../composables/useLlamadas'
import { servicioLlamadas } from '../servicios'
import { llamadasListado } from '../configuraciones/llamadas-listado.configuracion'
import { llamadasFiltros } from '../configuraciones/llamadas-filtros.configuracion'

const router = useRouter()
const { t } = useI18n({ useScope: 'global' })
const formatos = useFormatosRegionales()
const { demostracion } = useEstadoCrm()
const filtrosAbiertos = ref(false)
const consulta = useLlamadas({ filtros: llamadasFiltros, camposPermitidos: ['asunto', 'telefono'], busqueda: { debounce: true, intervalo: 350 } })
const disponible = computed(() => demostracion.value || servicioLlamadas.disponible)
const tabla = computed(() => ({ registros: consulta.coleccion.registros.value, columnas: llamadasListado.columnas, cargando: consulta.coleccion.cargando.value, estado: !disponible.value ? 'error' : consulta.coleccion.estado.value, error: consulta.coleccion.error.value, permitirReintentar: disponible.value, ordenamiento: consulta.ordenamiento.ordenamiento.value }))
const configuracionesFiltros = Object.fromEntries(llamadasFiltros.map(({ identificador }) => [identificador, { claveTitulo: `crm.llamadas.campos.${identificador}` }]))
function cargar() { if (disponible.value) void consulta.cargar().catch(() => {}) }
function buscar(evento) { consulta.busqueda.establecerTermino(evento.target.value) }
function detalle(id) { void router.push({ name: 'crm-llamada-detalle', params: { id } }) }
function crear() { void router.push({ name: 'crm-llamada-crear' }) }
function referencia(valor) { return valor && typeof valor === 'object' ? valor.nombre ?? String(valor.id) : valor ?? '—' }
function fechaHora(valor) { return valor ? formatos.formatearFechaHora(valor) : '—' }
function duracion(valor) {
  if (valor == null) return '—'
  return [Math.floor(valor / 3600), Math.floor((valor % 3600) / 60), valor % 60].map((parte) => String(parte).padStart(2, '0')).join(':')
}
onMounted(cargar)
watch(consulta.busqueda.terminoAplicado, cargar)
</script>

<template>
  <PaginaListado clave-titulo="crm.secciones.llamadas.titulo" :tabla="tabla" @cambiar-ordenamiento="consulta.cambiarOrdenamiento($event); cargar()" @reintentar="cargar">
    <template #acciones>
      <span v-if="demostracion" class="aviso-demostracion" role="status">{{ t('crm.empresas.demostracion') }}</span>
      <ControlPermiso v-if="demostracion" v-bind="autorizacionEscrituraDemostracionCrm"><template #default><BotonBase :etiqueta="t('crm.llamadas.crear.accion')" icono="agregar" @click="crear" /></template></ControlPermiso>
      <BotonBase :etiqueta="t('acciones.actualizar')" icono="actualizar" variante="secundario" @click="cargar" />
      <BotonBase :etiqueta="t('filtros.titulo')" icono="filtrar" variante="secundario" apariencia="contorno" :aria-expanded="filtrosAbiertos" @click="filtrosAbiertos = !filtrosAbiertos" />
    </template>
    <template #filtros>
      <label class="busqueda-llamadas">{{ t('crm.llamadas.buscar') }}<input type="search" :value="consulta.busqueda.termino.value" @input="buscar"></label>
      <FiltrosBase v-model:abierto="filtrosAbiertos" :modelo="consulta.filtros" :configuraciones="configuracionesFiltros" @aplicar="cargar" />
    </template>
    <template #celda-relacion="{ registro }">{{ referencia(registro.contacto) !== '—' ? referencia(registro.contacto) : referencia(registro.empresa) !== '—' ? referencia(registro.empresa) : referencia(registro.cliente) }}</template>
    <template #celda-direccion="{ registro }">{{ t(`crm.llamadas.direcciones.${registro.direccion}`) }}</template>
    <template #celda-programacion="{ registro }">{{ fechaHora(registro.fechaHoraProgramada ?? registro.fechaHoraInicioReal) }}</template>
    <template #celda-duracion="{ registro }">{{ duracion(registro.duracionConfirmadaSegundos) }}</template>
    <template #celda-resultado="{ registro }">{{ registro.resultado ? t(`crm.llamadas.resultados.${registro.resultado}`) : '—' }}</template>
    <template #celda-estado="{ registro }">{{ t(`crm.llamadas.estados.${registro.estado}`) }}</template>
    <template #acciones-registro="{ identificador }"><BotonBase :etiqueta="t('crm.llamadas.detalle.accion')" apariencia="texto" variante="secundario" @click="detalle(identificador)" /></template>
    <template #vacio><p>{{ disponible ? t('crm.llamadas.sinRegistros') : t('crm.llamadas.noDisponible') }}</p></template>
    <template #error><p role="alert">{{ t('crm.llamadas.noDisponible') }}</p></template>
    <template #paginacion><PaginacionBase :modelo="consulta.paginacion" :deshabilitado="consulta.coleccion.cargando.value" @cambiar="cargar" /></template>
  </PaginaListado>
</template>

<style scoped>
.aviso-demostracion { align-self: center; padding: .25rem .5rem; border-radius: var(--erp-radio-sm); background: var(--erp-color-superficie-secundaria); font-size: var(--erp-texto-sm); }
.busqueda-llamadas { display: grid; gap: var(--erp-espacio-1); max-width: 32rem; }
.busqueda-llamadas input { min-height: var(--erp-altura-campo); padding-inline: var(--erp-espacio-3); border: 1px solid var(--erp-color-borde-control); border-radius: var(--erp-radio-md); background: var(--erp-color-superficie); color: var(--erp-color-texto); }
</style>
