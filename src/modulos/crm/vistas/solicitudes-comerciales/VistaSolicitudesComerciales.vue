<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import ControlPermiso from '@/compartido/componentes/seguridad/ControlPermiso.vue'
import FiltrosBase from '@/compartido/componentes/filtros/FiltrosBase.vue'
import PaginacionBase from '@/compartido/componentes/paginacion/PaginacionBase.vue'
import PaginaListado from '@/compartido/componentes/crud/PaginaListado.vue'
import { useEstadoCrm } from '../../composables/useEstadoCrm'
import { useSolicitudesComerciales } from '../../composables/useSolicitudesComerciales'
import { servicioLineasNegocio, servicioSolicitudesComerciales } from '../../servicios'
import { PERMISOS_SOLICITUDES_COMERCIALES, solicitudesComercialesFiltros, solicitudesComercialesListado } from '../../configuraciones/solicitudes-comerciales.configuracion'

const propiedades = defineProps({ canal: { type: String, default: '' } })
const router = useRouter()
const { t } = useI18n()
const { demostracion } = useEstadoCrm()
const disponible = computed(() => demostracion.value || servicioSolicitudesComerciales.disponible)
const filtrosAbiertos = ref(false)
const lineas = ref([])
const configuracionesFiltros = computed(() => ({
  canal: { claveTitulo: 'crm.solicitudesComerciales.campos.canal', opciones: opcionesCanales.value },
  estadoAtencion: { claveTitulo: 'crm.solicitudesComerciales.campos.estadoAtencion', opciones: opcionesEstados.value },
  prioridad: { claveTitulo: 'crm.solicitudesComerciales.campos.prioridad', opciones: opcionesPrioridades.value },
  lineaNegocioId: { claveTitulo: 'crm.solicitudesComerciales.campos.lineaNegocio', opciones: opcionesLineas.value },
}))
const opcionesCanales = computed(() => ['web', 'whatsapp', 'correo', 'llamada', 'capturaAdministrativa'].map((valor) => ({ valor, etiqueta: t(`crm.solicitudesComerciales.opciones.canal.${valor}`) })))
const opcionesEstados = computed(() => ['recibida', 'enRevision', 'atendida', 'descartada'].map((valor) => ({ valor, etiqueta: t(`crm.solicitudesComerciales.opciones.estado.${valor}`) })))
const opcionesPrioridades = computed(() => ['baja', 'normal', 'alta', 'urgente'].map((valor) => ({ valor, etiqueta: t(`crm.solicitudesComerciales.opciones.prioridad.${valor}`) })))
const opcionesLineas = computed(() => lineas.value.map((linea) => ({ valor: linea.id, etiqueta: linea.nombre })))
const filtros = computed(() => solicitudesComercialesFiltros.filter((filtro) => !propiedades.canal || filtro.identificador !== 'canal'))
const consulta = useSolicitudesComerciales({
  canalFijo: propiedades.canal,
  filtros: filtros.value,
  camposPermitidos: ['folio', 'asunto', 'interesado.nombre', 'canal', 'estadoAtencion', 'prioridad', 'fechaRecepcion'],
  busqueda: { debounce: true, intervalo: 300 },
})
const registros = computed(() => consulta.coleccion.registros.value)
const tabla = computed(() => ({
  registros: registros.value,
  columnas: solicitudesComercialesListado.columnas,
  cargando: consulta.coleccion.cargando.value,
  estado: !disponible.value ? 'error' : consulta.coleccion.estado.value,
  error: !disponible.value ? { tipo: 'disponibilidad', claveMensaje: 'crm.solicitudesComerciales.noDisponible' } : consulta.coleccion.error.value,
  permitirReintentar: disponible.value,
  ordenamiento: consulta.ordenamiento.ordenamiento.value,
}))

async function cargar() { if (disponible.value) await consulta.cargar().catch(() => {}) }
function abrirDetalle(id) { void router.push({ name: 'crm-solicitud-comercial-detalle', params: { id } }) }
function editar(id) { void router.push({ name: 'crm-solicitud-comercial-editar', params: { id } }) }
function buscar(evento) { consulta.busqueda.establecerTermino(evento.target.value) }
function etiquetaCanal(valor) { return t(`crm.solicitudesComerciales.opciones.canal.${valor}`) }
function etiquetaEstado(valor) { return t(`crm.solicitudesComerciales.opciones.estado.${valor}`) }
function etiquetaPrioridad(valor) { return t(`crm.solicitudesComerciales.opciones.prioridad.${valor}`) }
async function cargarCatalogoLineas() {
  if (!disponible.value) return
  try {
    const respuesta = await servicioLineasNegocio.listar({ filter: { activo: true }, sort: 'orden', per_page: 100 })
    lineas.value = respuesta.datos
  } catch { lineas.value = [] }
}

onMounted(() => { void cargar(); void cargarCatalogoLineas() })
watch(consulta.busqueda.terminoAplicado, cargar)
</script>

<template>
  <PaginaListado
    :clave-titulo="canal ? 'crm.solicitudesWeb.titulo' : 'crm.solicitudesComerciales.titulo'"
    :descripcion="t(canal ? 'crm.solicitudesWeb.descripcion' : 'crm.solicitudesComerciales.descripcion')"
    icono="modulos.crm" :tabla="tabla"
    @cambiar-ordenamiento="consulta.cambiarOrdenamiento($event); cargar()" @reintentar="cargar"
  >
    <template #acciones>
      <span v-if="demostracion" class="solicitudes__demo" role="status">{{ t('crm.empresas.demostracion') }}</span>
      <ControlPermiso :permiso="PERMISOS_SOLICITUDES_COMERCIALES.crear" alcance-empresarial="empresa" requiere-contexto-empresarial>
        <template #default><BotonBase :etiqueta="t('crm.solicitudesComerciales.crear.accion')" icono="agregar" :deshabilitado="!disponible || !opcionesLineas.length" @click="router.push({ name: 'crm-solicitud-comercial-crear' })" /></template>
      </ControlPermiso>
      <BotonBase :etiqueta="t('acciones.actualizar')" icono="actualizar" variante="secundario" :deshabilitado="!disponible" @click="cargar" />
      <BotonBase :etiqueta="t('filtros.titulo')" icono="filtrar" variante="secundario" apariencia="contorno" :aria-expanded="filtrosAbiertos" @click="filtrosAbiertos = !filtrosAbiertos" />
    </template>
    <template #filtros>
      <label class="solicitudes__busqueda">{{ t('crm.solicitudesComerciales.buscar') }}<input type="search" :value="consulta.busqueda.termino.value" @input="buscar"></label>
      <FiltrosBase v-model:abierto="filtrosAbiertos" :modelo="consulta.filtros" :configuraciones="configuracionesFiltros" :deshabilitado="!disponible || consulta.coleccion.cargando.value" @aplicar="cargar" />
    </template>
    <template #celda-interesado="{ registro }">{{ registro.interesado.nombre }}</template>
    <template #celda-canal="{ registro }">{{ etiquetaCanal(registro.canal) }}</template>
    <template #celda-estado="{ registro }">{{ etiquetaEstado(registro.estadoAtencion) }}</template>
    <template #celda-prioridad="{ registro }">{{ etiquetaPrioridad(registro.prioridad) }}</template>
    <template #acciones-registro="{ identificador }">
      <BotonBase :etiqueta="t('crm.solicitudesComerciales.detalle.accion')" variante="secundario" apariencia="texto" @click="abrirDetalle(identificador)" />
      <ControlPermiso :permiso="PERMISOS_SOLICITUDES_COMERCIALES.editar" alcance-empresarial="empresa" requiere-contexto-empresarial>
        <template #default><BotonBase :etiqueta="t('crm.solicitudesComerciales.editar.accion')" variante="secundario" apariencia="texto" :deshabilitado="!disponible" @click="editar(identificador)" /></template>
      </ControlPermiso>
    </template>
    <template #vacio><p>{{ disponible ? t('crm.solicitudesComerciales.sinRegistros') : t('crm.solicitudesComerciales.noDisponible') }}</p></template>
    <template #error><p role="alert">{{ disponible ? t('crm.solicitudesComerciales.errorConsulta') : t('crm.solicitudesComerciales.noDisponible') }}</p><BotonBase v-if="disponible" :etiqueta="t('acciones.reintentar')" @click="cargar" /></template>
    <template #paginacion><PaginacionBase :modelo="consulta.paginacion" :deshabilitado="!disponible || consulta.coleccion.cargando.value" @cambiar="cargar" /></template>
  </PaginaListado>
</template>

<style scoped>
.solicitudes__demo { align-self: center; padding: var(--erp-espacio-1) var(--erp-espacio-2); border-radius: var(--erp-radio-sm); background: var(--erp-color-superficie-secundaria); color: var(--erp-color-texto); font-size: var(--erp-texto-sm); }
.solicitudes__busqueda { display: grid; gap: var(--erp-espacio-1); max-width: 32rem; }
.solicitudes__busqueda input { min-height: var(--erp-altura-campo); padding-inline: var(--erp-espacio-3); border: 1px solid var(--erp-color-borde-control); border-radius: var(--erp-radio-md); background: var(--erp-color-superficie); color: var(--erp-color-texto); }
</style>
