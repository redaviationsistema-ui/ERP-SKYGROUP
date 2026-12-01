<script setup>
import { computed, defineAsyncComponent, ref } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import ContenedorPagina from '@/layouts/componentes/ContenedorPagina.vue'
import EncabezadoPagina from '@/compartido/componentes/estructura/EncabezadoPagina.vue'
import EstadoBase from '@/compartido/componentes/estados/EstadoBase.vue'
import NavegacionSeccionesCrm from '../componentes/NavegacionSeccionesCrm.vue'
import TarjetaKpi from '@/modulos/panel/componentes/indicadores/TarjetaKpi.vue'
import FiltrosReporteCrm from '../componentes/FiltrosReporteCrm.vue'
import GraficoDistribucionCrm from '../componentes/GraficoDistribucionCrm.vue'
import { etiquetarDatosGraficoCrm } from '../utilidades/etiquetasGraficosCrm'
import { useDashboardCrm } from '../composables/useDashboardCrm'
import { useContextoEmpresarial } from '@/compartido/composables/useContextoEmpresarial'

const GraficoEtapasCrm = defineAsyncComponent(() => import('../componentes/GraficoEtapasCrm.vue'))
const { t, te } = useI18n({ useScope: 'global' })
const rutaActual = useRoute()
const contextoEmpresarial = useContextoEmpresarial()
const filtrosAbiertos = ref(false)
const dashboard = useDashboardCrm(() => rutaActual.name === 'crm')
const empresaActual = computed(() => contextoEmpresarial.empresaActiva.value?.nombre
  || contextoEmpresarial.empresaActiva.value?.razonSocial
  || contextoEmpresarial.empresaActiva.value?.codigo
  || contextoEmpresarial.contextoConfirmado.value?.empresaId)
const clavesIndicadores = Object.freeze([
  ['clientesActivos', 'clientesActivos', 'modulos.crm'], ['prospectosNuevos', 'prospectosNuevos', 'indicadores.captacion'],
  ['prospectosCalificados', 'prospectosCalificados', 'indicadores.calificacion'], ['oportunidadesAbiertas', 'oportunidadesAbiertas', 'indicadores.oportunidad'],
  ['oportunidadesGanadas', 'oportunidadesGanadas', 'estados.correcto'], ['oportunidadesPerdidas', 'oportunidadesPerdidas', 'estados.cancelado'],
  ['tasaConversion', 'tasaConversion', 'modulos.reportes'], ['llamadasCompletadas', 'llamadasCompletadas', 'indicadores.atencion'],
  ['seguimientosPendientes', 'seguimientosPendientes', 'estados.pendiente'], ['seguimientosVencidos', 'seguimientosVencidos', 'estados.advertencia'],
  ['tareasPendientes', 'tareasPendientes', 'modulos.compras'], ['tareasVencidas', 'tareasVencidas', 'estados.advertencia'],
])
const captacion = ['solicitudesRecibidas', 'solicitudesPendientes', 'solicitudesEnAtencion', 'solicitudesAtendidas', 'solicitudesWeb']
const cotizaciones = ['cotizacionesAutorizadas', 'cotizacionesVinculadas', 'cotizacionesSinVincular', 'cotizacionesAsignadas', 'cotizacionesSinAsignar']
const indicadoresNuevos = [...captacion, ...cotizaciones, 'actividadesRegistradas']
const iconosEspecializados = {
  solicitudesRecibidas: 'indicadores.solicitudes',
  solicitudesPendientes: 'estados.pendiente',
  solicitudesEnAtencion: 'indicadores.atencion',
  solicitudesAtendidas: 'estados.correcto',
  solicitudesWeb: 'indicadores.web',
  cotizacionesAsignadas: 'indicadores.captacion',
  cotizacionesSinAsignar: 'estados.pendiente',
  actividadesRegistradas: 'modulos.compras',
}
const distribucionesNuevas = ['solicitudesCanal', 'solicitudesLinea', 'cotizacionesLinea', 'cotizacionesAsignacion', 'cotizacionesEjecutivo', 'cargaEjecutivo']
const indicadores = computed(() => {
  if (!dashboard.datos.value) return []
  const configuraciones = new Map([...clavesIndicadores, ...indicadoresNuevos.map((id) => [id, id, iconosEspecializados[id] ?? 'modulos.pdf'])].map(([id, clave, icono]) => [id, {
    identificador: `crm-${id}`, widgetId: `crm-${id}`, claveTitulo: `crm.dashboard.indicadores.${clave}.titulo`,
    claveDescripcion: `crm.dashboard.indicadores.${clave}.descripcion`, tipo: 'indicador', icono,
    requisitosAutorizacion: { permiso: 'crm.consultar', alcanceEmpresarial: 'empresa', requiereContextoEmpresarial: true },
  }]))
  const disponibles = dashboard.datos.value.indicadores.filter(({ disponibilidad }) => disponibilidad !== 'noAutorizado')
    .map((indicador) => ({ configuracion: configuraciones.get(indicador.identificador), indicador: { ...indicador, identificador: `crm-${indicador.identificador}`, metadatos: { empresaId: dashboard.datos.value.metadatos.empresaId } } }))
    .filter(({ configuracion }) => configuracion)
  return [...disponibles, ...dashboard.datos.value.valoresPipeline.map(({ moneda, valor }) => ({
    configuracion: { identificador: `crm-pipeline-${moneda}`, widgetId: `crm-pipeline-${moneda}`, claveTitulo: 'crm.dashboard.indicadores.valorPipeline.titulo', claveDescripcion: 'crm.dashboard.indicadores.valorPipeline.descripcion', tipo: 'indicador', icono: 'modulos.reportes', unidad: null, requisitosAutorizacion: { permiso: 'crm.consultar', alcanceEmpresarial: 'empresa', requiereContextoEmpresarial: true } },
    indicador: { identificador: `crm-pipeline-${moneda}`, valor, tipo: 'monetario', moneda, disponibilidad: 'disponible', metadatos: { empresaId: dashboard.datos.value.metadatos.empresaId } },
  }))]
})
const gruposIndicadores = computed(() => {
  const cartera = new Set(['clientesActivos', 'prospectosNuevos', 'prospectosCalificados', 'oportunidadesAbiertas'])
  const desempeno = new Set(['oportunidadesGanadas', 'oportunidadesPerdidas', 'tasaConversion'])
  const grupos = { cartera: [], captacion: [], cotizaciones: [], desempeno: [], seguimiento: [], valorPipeline: [] }
  for (const elemento of indicadores.value) {
    const id = elemento.configuracion.widgetId.slice(4)
    if (id.startsWith('pipeline-')) grupos.valorPipeline.push(elemento)
    else if (cartera.has(id)) grupos.cartera.push(elemento)
    else if (captacion.includes(id)) grupos.captacion.push(elemento)
    else if (cotizaciones.includes(id)) grupos.cotizaciones.push(elemento)
    else if (desempeno.has(id)) grupos.desempeno.push(elemento)
    else grupos.seguimiento.push(elemento)
  }
  return Object.entries(grupos).filter(([, elementos]) => elementos.length)
})
const distribuciones = computed(() => (dashboard.datos.value?.distribuciones ?? [])
  .filter(({ elementos, id }) => elementos.length || distribucionesNuevas.includes(id))
  .map(({ id, elementos }) => ({
    id, nuevo: distribucionesNuevas.includes(id), titulo: t(`crm.dashboard.distribuciones.${id}`),
    elementos: etiquetarDatosGraficoCrm(id, elementos, { t, te }),
  })))
</script>

<template>
  <ContenedorPagina v-if="rutaActual.name === 'crm'" class="vista-crm">
    <EncabezadoPagina aeronautico :titulo="t('crm.dashboard.titulo')" :descripcion="t('crm.descripcion')" icono="modulos.crm">
      <template #contenido-adicional>
        <div class="vista-crm__contexto" role="status" data-testid="crm-contexto-empresa">
          <span>{{ t('crm.contextoEmpresa') }}</span>
          <strong>{{ empresaActual || t('contexto.sinConfirmar') }}</strong>
        </div>
        <EstadoBase :etiqueta="t('modulos.estadosImplementacion.desarrollo')" variante="informacion" icono="estados.informacion" />
      </template>
    </EncabezadoPagina>
    <NavegacionSeccionesCrm />
    <section class="vista-crm__dashboard" aria-labelledby="crm-dashboard-titulo" data-testid="dashboard-crm">
      <div class="vista-crm__dashboard-encabezado"><div><p id="crm-dashboard-titulo">{{ t('crm.dashboard.descripcion') }}</p></div></div>
      <div class="vista-crm__barra-filtros">
        <FiltrosReporteCrm :modelo="dashboard.filtrosProvisionales.value" :opciones="dashboard.datos.value?.opciones" :deshabilitado="dashboard.cargando.value" compacto :abierto="filtrosAbiertos" @actualizar:modelo="Object.assign(dashboard.filtrosProvisionales.value, $event)" @aplicar="dashboard.aplicarFiltros" @alternar="filtrosAbiertos = !filtrosAbiertos" @actualizar="dashboard.actualizar" />
      </div>
      <p v-if="dashboard.estado.value === 'cargando'" class="vista-crm__estado" role="status">{{ t('estados.cargando') }}</p>
      <p v-else-if="dashboard.estado.value === 'noDisponible'" class="vista-crm__estado" role="status">{{ t('crm.dashboard.servicioNoDisponible') }}</p>
      <p v-else-if="dashboard.estado.value === 'error'" class="vista-crm__estado" role="alert">{{ t(dashboard.error.value?.api?.claveMensaje || 'errores.api.inesperado') }}</p>
      <p v-if="dashboard.datos.value?.metadatos.demostracion" class="vista-crm__demostracion" role="status">{{ t('crm.dashboard.demostracion') }}</p>
      <p v-if="dashboard.datos.value?.parcial" class="vista-crm__estado" role="status">{{ t('crm.reportes.coberturaParcial') }}</p>
      <section v-for="[grupo, elementos] in gruposIndicadores" :key="grupo" class="vista-crm__grupo"
        :aria-labelledby="`crm-kpi-${grupo}`">
        <h2 :id="`crm-kpi-${grupo}`">{{ t(`crm.dashboard.gruposKpi.${grupo}`) }}</h2>
        <div class="vista-crm__indicadores" :style="{ '--crm-kpi-columnas': elementos.length }">
          <TarjetaKpi v-for="elemento in elementos" :key="elemento.configuracion.widgetId" :configuracion="elemento.configuracion" :indicador="elemento.indicador" estado-carga="disponible" />
        </div>
      </section>
      <div v-if="dashboard.datos.value?.etapas.length || distribuciones.length" class="vista-crm__graficos" data-testid="graficos-crm-generales">
        <GraficoEtapasCrm v-if="dashboard.datos.value?.etapas.length" :etapas="dashboard.datos.value.etapas" compacto />
        <GraficoDistribucionCrm v-for="distribucion in distribuciones.filter(({ nuevo }) => !nuevo)" :key="distribucion.id" :titulo="distribucion.titulo" :elementos="distribucion.elementos" />
      </div>
      <section v-if="distribuciones.some(({ nuevo }) => nuevo)" class="vista-crm__grupo" aria-labelledby="crm-graficos-especializados">
        <h2 id="crm-graficos-especializados">{{ t('crm.dashboard.especializado.titulo') }}</h2>
        <p class="vista-crm__nota">{{ t('crm.dashboard.especializado.alcance') }}</p>
        <div class="vista-crm__graficos" data-testid="graficos-crm-especializados">
          <GraficoDistribucionCrm v-for="distribucion in distribuciones.filter(({ nuevo }) => nuevo)" :key="distribucion.id" :titulo="distribucion.titulo" :elementos="distribucion.elementos" />
        </div>
      </section>
    </section>
    <p class="vista-crm__nota">{{ t('crm.disponibilidad.descripcion') }}</p>
  </ContenedorPagina>
  <ContenedorPagina v-else>
    <NavegacionSeccionesCrm />
    <RouterView />
  </ContenedorPagina>
</template>

<style scoped>
.vista-crm { padding-block-end: var(--erp-espacio-6); }
.vista-crm__dashboard { display: grid; min-width: 0; gap: var(--erp-separacion-elementos); }
.vista-crm__dashboard-encabezado p { margin: 0; color: var(--erp-color-texto-secundario); }
.vista-crm__grupo { display: grid; min-width: 0; gap: var(--erp-espacio-2); container-type: inline-size; }
.vista-crm__grupo h2 { margin: 0; font-size: var(--erp-texto-md); font-weight: 650; }
.vista-crm__indicadores { display: grid; grid-template-columns: repeat(min(var(--crm-kpi-columnas), 5), minmax(0, 1fr)); align-items: start; gap: var(--erp-espacio-2); }
.vista-crm__graficos { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 19rem), 1fr)); align-items: start; gap: var(--erp-espacio-2); }
.vista-crm__barra-filtros { min-width: 0; }
@container (max-width: 70rem) { .vista-crm__indicadores { grid-template-columns: repeat(min(var(--crm-kpi-columnas), 4), minmax(0, 1fr)); } }
@container (max-width: 53rem) { .vista-crm__indicadores { grid-template-columns: repeat(min(var(--crm-kpi-columnas), 3), minmax(0, 1fr)); } }
@container (max-width: 40rem) { .vista-crm__indicadores { grid-template-columns: repeat(min(var(--crm-kpi-columnas), 2), minmax(0, 1fr)); } }
@container (max-width: 23rem) { .vista-crm__indicadores { grid-template-columns: minmax(0, 1fr); } }
.vista-crm__demostracion { width: fit-content; margin: 0; padding: var(--erp-espacio-1) var(--erp-espacio-2); border-radius: var(--erp-radio-sm); color: var(--erp-color-texto-secundario); background: var(--erp-color-superficie-secundaria); font-size: var(--erp-texto-sm); }
.vista-crm__contexto { display: grid; gap: var(--erp-espacio-1); min-width: 0; }
.vista-crm__contexto span, .vista-crm__nota { color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-sm); }
.vista-crm__contexto strong { overflow-wrap: anywhere; }
.vista-crm__nota { margin: 0; }
.vista-crm :deep(.encabezado-pagina__adicional) { display: flex; flex-wrap: wrap; align-items: center; gap: var(--erp-espacio-3); }
.vista-crm__indicadores :deep(.widget-panel) { height: auto; }
.vista-crm__indicadores :deep(.tarjeta-base) { align-content: start; gap: var(--erp-espacio-2); }
.vista-crm__indicadores :deep(.tarjeta-base__textos p) { font-size: var(--erp-texto-xs); }
</style>
