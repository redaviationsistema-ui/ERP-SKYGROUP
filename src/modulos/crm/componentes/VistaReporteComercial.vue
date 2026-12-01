<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useFormatosRegionales } from '@/compartido/composables/useFormatosRegionales'
import { presentarValorIndicador } from '@/modulos/panel/utilidades/presentarIndicador'
import { reporteCrmPorId } from '../configuraciones/reportes-crm.configuracion'
import { useReporteCrm } from '../composables/useReporteCrm'
import FiltrosReporteCrm from './FiltrosReporteCrm.vue'
import GraficoEtapasCrm from './GraficoEtapasCrm.vue'
import GraficoConversionCrm from './GraficoConversionCrm.vue'
import ContenedorPagina from '@/layouts/componentes/ContenedorPagina.vue'
import EncabezadoPagina from '@/compartido/componentes/estructura/EncabezadoPagina.vue'
import EstadoVacio from '@/compartido/componentes/estados/EstadoVacio.vue'
import EstadoError from '@/compartido/componentes/estados/EstadoError.vue'

const propiedades = defineProps({ identificador: { type: String, required: true } })
const { t, te } = useI18n({ useScope: 'global' })
const formatos = useFormatosRegionales()
const reporte = computed(() => reporteCrmPorId(propiedades.identificador))
const consulta = useReporteCrm(propiedades.identificador)
const filas = computed(() => consulta.datos.value?.registros ?? [])
const campos = computed(() => ({
  'solicitudes-comerciales': ['lineaNegocioId', 'responsable', 'canal', 'estado'],
  cotizaciones: ['lineaNegocioId', 'responsable', 'estado', 'vinculacion', 'asignacion'],
  asignaciones: ['lineaNegocioId', 'responsable', 'estado', 'vinculacion', 'asignacion'],
  'lineas-negocio': ['lineaNegocioId', 'canal', 'vinculacion', 'asignacion'],
  clientes: ['estado', 'categoria', 'responsable'],
  prospectos: ['estado', 'origen', 'categoria', 'lineaNegocioId', 'responsable'],
  oportunidades: ['estado', 'etapa', 'categoria', 'lineaNegocioId', 'responsable', 'moneda'],
  conversion: ['estado', 'etapa', 'categoria', 'lineaNegocioId', 'responsable'],
  llamadas: ['estado', 'lineaNegocioId', 'responsable'],
  seguimientos: ['estado', 'lineaNegocioId', 'responsable'],
  tareas: ['estado', 'lineaNegocioId', 'responsable'],
  ejecutivos: ['lineaNegocioId', 'responsable'],
}[propiedades.identificador]))
const columnas = computed(() => {
  const cabeceras = {
    clientes: ['razonSocial', 'estado', 'categoriaComercial'], prospectos: ['nombre', 'estado', 'origenComercial', 'calificacionComercial', 'lineaNegocio', 'solicitud'],
    oportunidades: ['titulo', 'estado', 'etapaComercial', 'categoriaComercial', 'importeEstimado', 'lineaNegocio', 'solicitud'], conversion: ['titulo', 'estado', 'etapaComercial', 'lineaNegocio', 'solicitud'],
    llamadas: ['asunto', 'estado', 'resultado', 'folioCotizacion', 'lineaNegocio'], seguimientos: ['asunto', 'estado', 'fechaHoraProgramada', 'folioCotizacion', 'lineaNegocio'],
    tareas: ['titulo', 'estado', 'prioridad', 'venceEn', 'folioCotizacion', 'lineaNegocio'], ejecutivos: ['titulo', 'prospectosAsignados', 'oportunidadesGestionadas', 'oportunidadesGanadas', 'llamadasCompletadas', 'seguimientosRealizados', 'tareasAsignadas', 'tareasCompletadas', 'actividadesRegistradas', 'cotizacionesAsignadas'],
    'solicitudes-comerciales': ['folio', 'asunto', 'fechaRecepcion', 'canal', 'estadoAtencion', 'lineaNegocio'],
    cotizaciones: ['folio', 'creadaEn', 'estadoOriginal', 'lineaNegocio', 'vinculacion', 'moneda'],
    asignaciones: ['folio', 'lineaNegocio', 'asignacion', 'responsable'],
    'lineas-negocio': ['lineaNegocio', 'solicitudes', 'cotizaciones'],
  }
  return cabeceras[propiedades.identificador] ?? []
})

function etiquetaColumna(campo) { return t(`crm.reportes.columnas.${campo}`, campo) }
function presentarCelda(valor, campo) {
  if (campo === 'moneda' && valor == null) return t('crm.reportes.monedaSinConfirmar')
  if (valor?.claveNombre) return t(valor.claveNombre)
  const espacios = { canal: 'crm.solicitudesComerciales.opciones.canal', estadoAtencion: 'crm.solicitudesComerciales.opciones.estado', vinculacion: 'crm.dashboard.especializado', asignacion: 'crm.dashboard.especializado' }
  const clave = espacios[campo] && `${espacios[campo]}.${valor}`
  if (clave && te(clave)) return t(clave)
  if (valor == null || valor === '') return '—'
  if (campo === 'fechaRecepcion' || (campo === 'creadaEn' && /^\d{4}-\d{2}-\d{2}$/.test(String(valor)))) return formatos.formatearFecha(valor)
  if (campo === 'creadaEn' || campo === 'fechaHoraProgramada' || campo === 'venceEn') return formatos.formatearFechaHora(valor)
  if (campo === 'importeEstimado' && valor && typeof valor === 'object' && valor.moneda) {
    return presentarValorIndicador({ valor: valor.valor, tipo: 'monetario', moneda: valor.moneda, formatos }).texto
  }
  if (typeof valor === 'object') return valor.nombre ?? valor.razonSocial ?? valor.valor ?? valor.id ?? '—'
  return String(valor)
}
function presentarTasa(valor) { return formatos.formatearPorcentaje(Number(valor)) }
function presentarPipeline(total) {
  const valor = presentarValorIndicador({ valor: total.valor, tipo: 'monetario', moneda: total.moneda, formatos }).texto
  return t('crm.reportes.pipelineMoneda', { moneda: total.moneda, valor })
}
function aplicarFiltros() {
  const filtros = consulta.filtrosProvisionales.value
  if (filtros.fechaInicial && filtros.fechaFinal && filtros.fechaInicial > filtros.fechaFinal) return
  void consulta.aplicarFiltros()
}
</script>

<template>
  <ContenedorPagina class="vista-reporte-comercial" data-testid="vista-reporte-crm">
    <EncabezadoPagina :titulo="t(`${reporte.clave}.titulo`)" :descripcion="t(`${reporte.clave}.descripcion`)" :icono="reporte.icono">
      <template #contenido-adicional><button type="button" class="vista-reporte-comercial__actualizar" :disabled="consulta.cargando.value" @click="consulta.actualizar">{{ t('crm.reportes.actualizar') }}</button></template>
    </EncabezadoPagina>
    <p v-if="consulta.estado.value === 'disponible' && consulta.datos.value?.metadatos.demostracion" role="status" class="vista-reporte-comercial__demo">{{ t('crm.reportes.demostracion') }}</p>
    <FiltrosReporteCrm :modelo="consulta.filtrosProvisionales.value" :deshabilitado="consulta.cargando.value" :campos="campos" :estado-solicitud="identificador === 'solicitudes-comerciales'" :opciones="consulta.datos.value?.opciones" :busqueda="consulta.busquedaProvisional.value" @actualizar:busqueda="consulta.busquedaProvisional.value = $event" @actualizar:modelo="Object.assign(consulta.filtrosProvisionales.value, $event)" @aplicar="aplicarFiltros" />
    <p v-if="consulta.estado.value === 'cargando'" role="status">{{ t('estados.cargando') }}</p>
    <EstadoError v-else-if="consulta.estado.value === 'error'" :error="consulta.error.value" :titulo="t('crm.reportes.error')" />
    <EstadoVacio v-else-if="consulta.estado.value === 'noDisponible'" :titulo="t('crm.dashboard.noDisponible')" :descripcion="t('crm.dashboard.servicioNoDisponible')" icono="estados.pendiente" />
    <template v-else-if="consulta.estado.value === 'disponible' && consulta.datos.value">
      <p v-if="reporte.requisitos" class="vista-reporte-comercial__total">{{ t(`${reporte.clave}.alcance`) }}</p>
      <p v-if="consulta.datos.value.parcial" class="vista-reporte-comercial__total" role="status">{{ t('crm.reportes.coberturaParcial') }}</p>
      <p v-if="consulta.datos.value.resumen?.total !== undefined" class="vista-reporte-comercial__total" role="status">{{ t('crm.reportes.totalConfirmado', { total: consulta.datos.value.resumen.total }) }}</p>
      <p v-if="identificador === 'conversion'" class="vista-reporte-comercial__total" role="status">{{ t('crm.reportes.conversionDefinicion', { ganadas: consulta.datos.value.resumen.ganadas, cerradas: consulta.datos.value.resumen.cerradas }) }} {{ consulta.datos.value.resumen.tasa === null ? t('crm.reportes.sinDenominador') : presentarTasa(consulta.datos.value.resumen.tasa) }}</p>
      <GraficoConversionCrm v-if="identificador === 'conversion' && consulta.datos.value.resumen.cerradas > 0" :ganadas="consulta.datos.value.resumen.ganadas" :perdidas="consulta.datos.value.resumen.cerradas - consulta.datos.value.resumen.ganadas" />
      <GraficoEtapasCrm v-if="identificador === 'oportunidades' && consulta.datos.value.etapas?.length" :etapas="consulta.datos.value.etapas" />
      <div v-if="identificador === 'oportunidades'" class="vista-reporte-comercial__monedas"><p v-for="total in consulta.datos.value.resumen?.porMoneda ?? []" :key="total.moneda">{{ presentarPipeline(total) }}</p></div>
      <div class="vista-reporte-comercial__tabla-contenedor">
        <table class="vista-reporte-comercial__tabla">
          <thead><tr><th v-for="columna in columnas" :key="columna" scope="col" :aria-sort="consulta.orden.value.campo === columna ? consulta.orden.value.direccion === 'asc' ? 'ascending' : 'descending' : undefined"><button type="button" @click="consulta.ordenar(columna)">{{ etiquetaColumna(columna) }}<span aria-hidden="true">{{ consulta.orden.value.campo === columna ? consulta.orden.value.direccion === 'asc' ? ' ↑' : ' ↓' : '' }}</span></button></th></tr></thead>
          <tbody><tr v-for="fila in filas" :key="fila.id"><td v-for="columna in columnas" :key="columna">{{ presentarCelda(fila[columna], columna) }}</td></tr><tr v-if="!filas.length"><td :colspan="columnas.length">{{ t('crm.reportes.sinRegistros') }}</td></tr></tbody>
        </table>
      </div>
      <nav class="vista-reporte-comercial__paginacion" :aria-label="t('crm.reportes.paginacion')">
        <button type="button" :disabled="consulta.pagina.value <= 1 || consulta.cargando.value" @click="consulta.cambiarPagina(consulta.pagina.value - 1)">{{ t('crm.reportes.anterior') }}</button>
        <span>{{ t('crm.reportes.pagina', { pagina: consulta.pagina.value, total: Math.max(1, Math.ceil((consulta.datos.value.total ?? 0) / consulta.datos.value.porPagina)) }) }}</span>
        <button type="button" :disabled="!consulta.datos.value.total || consulta.pagina.value * consulta.datos.value.porPagina >= consulta.datos.value.total || consulta.cargando.value" @click="consulta.cambiarPagina(consulta.pagina.value + 1)">{{ t('crm.reportes.siguiente') }}</button>
      </nav>
    </template>
  </ContenedorPagina>
</template>

<style scoped>
.vista-reporte-comercial { display: grid; gap: var(--erp-separacion-elementos); padding-block-end: var(--erp-espacio-6); }
.vista-reporte-comercial__demo, .vista-reporte-comercial__total, .vista-reporte-comercial__monedas p { margin: 0; color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-sm); }
.vista-reporte-comercial__demo { width: fit-content; padding: var(--erp-espacio-1) var(--erp-espacio-2); border-radius: var(--erp-radio-sm); background: var(--erp-color-superficie-secundaria); }
.vista-reporte-comercial__actualizar, .vista-reporte-comercial__paginacion button { min-height: var(--erp-altura-campo); padding-inline: var(--erp-espacio-3); border: 1px solid var(--erp-color-borde-control); border-radius: var(--erp-radio-md); color: var(--erp-color-texto); background: var(--erp-color-superficie); cursor: pointer; }
.vista-reporte-comercial__tabla-contenedor { min-width: 0; overflow-x: auto; border: var(--erp-borde-grosor) solid var(--erp-color-borde); border-radius: var(--erp-radio-tarjeta); }
.vista-reporte-comercial__tabla { width: 100%; border-collapse: collapse; background: var(--erp-color-superficie); }
.vista-reporte-comercial__tabla th, .vista-reporte-comercial__tabla td { padding: var(--erp-espacio-2) var(--erp-espacio-3); border-block-end: var(--erp-borde-grosor) solid var(--erp-color-borde); text-align: start; }
.vista-reporte-comercial__tabla th button { border: 0; color: inherit; background: transparent; font: inherit; font-weight: 700; cursor: pointer; }
.vista-reporte-comercial__tabla td { overflow-wrap: anywhere; }
.vista-reporte-comercial__paginacion { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: var(--erp-espacio-2); }
@media (prefers-reduced-motion: reduce) { .vista-reporte-comercial *, .vista-reporte-comercial *::before, .vista-reporte-comercial *::after { scroll-behavior: auto !important; transition-duration: .01ms !important; animation-duration: .01ms !important; } }
</style>
