<script setup>
import { computed } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import ContenedorPagina from '@/layouts/componentes/ContenedorPagina.vue'
import EncabezadoPagina from '@/compartido/componentes/estructura/EncabezadoPagina.vue'
import IconoBase from '@/compartido/componentes/iconografia/IconoBase.vue'
import EstadoBase from '@/compartido/componentes/estados/EstadoBase.vue'
import NavegacionContextual from '@/layouts/componentes/navegacion/NavegacionContextual.vue'
import NavegacionSeccionesCrm from '../componentes/NavegacionSeccionesCrm.vue'
import { defineAsyncComponent } from 'vue'
import TarjetaKpi from '@/modulos/panel/componentes/indicadores/TarjetaKpi.vue'
import FiltrosReporteCrm from '../componentes/FiltrosReporteCrm.vue'
import GraficoDistribucionCrm from '../componentes/GraficoDistribucionCrm.vue'
import { useDashboardCrm } from '../composables/useDashboardCrm'
import { useContextoEmpresarial } from '@/compartido/composables/useContextoEmpresarial'
import { GRUPOS_CRM, SECCIONES_CRM } from '../configuraciones/crm.configuracion'

const GraficoEtapasCrm = defineAsyncComponent(() => import('../componentes/GraficoEtapasCrm.vue'))
const { t } = useI18n({ useScope: 'global' })
const rutaActual = useRoute()
const contextoEmpresarial = useContextoEmpresarial()
const dashboard = useDashboardCrm(() => rutaActual.name === 'crm')
const empresaActual = computed(() => contextoEmpresarial.empresaActiva.value?.nombre
  || contextoEmpresarial.empresaActiva.value?.razonSocial
  || contextoEmpresarial.empresaActiva.value?.codigo
  || contextoEmpresarial.contextoConfirmado.value?.empresaId)
const grupos = computed(() => GRUPOS_CRM.map((grupo) => ({
  ...grupo,
  titulo: t(grupo.clave),
  secciones: SECCIONES_CRM
    .filter((seccion) => seccion.grupo === grupo.id)
    .sort((a, b) => a.orden - b.orden)
    .map((seccion) => ({ ...seccion, titulo: t(`${seccion.clave}.titulo`), descripcion: t(`${seccion.clave}.descripcion`) })),
})))
const clavesIndicadores = Object.freeze([
  ['clientesActivos', 'clientesActivos', 'modulos.crm'], ['prospectosNuevos', 'prospectosNuevos', 'modulos.crm'],
  ['prospectosCalificados', 'prospectosCalificados', 'modulos.crm'], ['oportunidadesAbiertas', 'oportunidadesAbiertas', 'modulos.crm'],
  ['oportunidadesGanadas', 'oportunidadesGanadas', 'modulos.crm'], ['oportunidadesPerdidas', 'oportunidadesPerdidas', 'modulos.crm'],
  ['tasaConversion', 'tasaConversion', 'modulos.reportes'], ['llamadasCompletadas', 'llamadasCompletadas', 'modulos.crm'],
  ['seguimientosPendientes', 'seguimientosPendientes', 'modulos.crm'], ['seguimientosVencidos', 'seguimientosVencidos', 'modulos.crm'],
  ['tareasPendientes', 'tareasPendientes', 'modulos.crm'], ['tareasVencidas', 'tareasVencidas', 'modulos.crm'],
])
const indicadores = computed(() => {
  if (!dashboard.datos.value) return []
  const configuraciones = new Map(clavesIndicadores.map(([id, clave, icono]) => [id, {
    identificador: `crm-${id}`, widgetId: `crm-${id}`, claveTitulo: `crm.dashboard.indicadores.${clave}.titulo`,
    claveDescripcion: `crm.dashboard.indicadores.${clave}.descripcion`, tipo: 'indicador', icono,
    requisitosAutorizacion: { permiso: 'crm.consultar', alcanceEmpresarial: 'empresa', requiereContextoEmpresarial: true },
  }]))
  const disponibles = dashboard.datos.value.indicadores.filter(({ disponibilidad }) => disponibilidad === 'disponible')
    .map((indicador) => ({ configuracion: configuraciones.get(indicador.identificador), indicador: { ...indicador, identificador: `crm-${indicador.identificador}`, metadatos: { empresaId: dashboard.datos.value.metadatos.empresaId } } }))
    .filter(({ configuracion }) => configuracion)
  return [...disponibles, ...dashboard.datos.value.valoresPipeline.map(({ moneda, valor }) => ({
    configuracion: { identificador: `crm-pipeline-${moneda}`, widgetId: `crm-pipeline-${moneda}`, claveTitulo: 'crm.dashboard.indicadores.valorPipeline.titulo', claveDescripcion: 'crm.dashboard.indicadores.valorPipeline.descripcion', tipo: 'indicador', icono: 'modulos.reportes', unidad: null, requisitosAutorizacion: { permiso: 'crm.consultar', alcanceEmpresarial: 'empresa', requiereContextoEmpresarial: true } },
    indicador: { identificador: `crm-pipeline-${moneda}`, valor, tipo: 'monetario', moneda, disponibilidad: 'disponible', metadatos: { empresaId: dashboard.datos.value.metadatos.empresaId } },
  }))]
})
const distribuciones = computed(() => (dashboard.datos.value?.distribuciones ?? [])
  .filter(({ elementos }) => elementos.length)
  .map((distribucion) => ({ ...distribucion, titulo: t(`crm.dashboard.distribuciones.${distribucion.id}`) })))
</script>

<template>
  <ContenedorPagina v-if="rutaActual.name === 'crm'" class="vista-crm">
    <NavegacionContextual>
      <template #navegacionSecundaria><NavegacionSeccionesCrm /></template>
    </NavegacionContextual>
    <EncabezadoPagina :titulo="t('crm.titulo')" :descripcion="t('crm.descripcion')" icono="modulos.crm">
      <template #contenido-adicional>
        <div class="vista-crm__contexto" role="status" data-testid="crm-contexto-empresa">
          <span>{{ t('crm.contextoEmpresa') }}</span>
          <strong>{{ empresaActual || t('contexto.sinConfirmar') }}</strong>
        </div>
        <EstadoBase :etiqueta="t('modulos.estadosImplementacion.desarrollo')" variante="informacion" icono="estados.informacion" />
      </template>
    </EncabezadoPagina>
    <section class="vista-crm__dashboard" aria-labelledby="crm-dashboard-titulo" data-testid="dashboard-crm">
      <div class="vista-crm__dashboard-encabezado"><div><h2 id="crm-dashboard-titulo">{{ t('crm.dashboard.titulo') }}</h2><p>{{ t('crm.dashboard.descripcion') }}</p></div><button type="button" :disabled="dashboard.cargando.value" @click="dashboard.actualizar">{{ t('crm.dashboard.actualizar') }}</button></div>
      <FiltrosReporteCrm :modelo="dashboard.filtrosProvisionales.value" :deshabilitado="dashboard.cargando.value" @actualizar:modelo="Object.assign(dashboard.filtrosProvisionales.value, $event)" @aplicar="dashboard.aplicarFiltros" />
      <p v-if="dashboard.estado.value === 'cargando'" class="vista-crm__estado" role="status">{{ t('estados.cargando') }}</p>
      <p v-else-if="dashboard.estado.value === 'noDisponible'" class="vista-crm__estado" role="status">{{ t('crm.dashboard.servicioNoDisponible') }}</p>
      <p v-else-if="dashboard.estado.value === 'error'" class="vista-crm__estado" role="alert">{{ t(dashboard.error.value?.api?.claveMensaje || 'errores.api.inesperado') }}</p>
      <p v-if="dashboard.datos.value?.metadatos.demostracion" class="vista-crm__demostracion" role="status">{{ t('crm.dashboard.demostracion') }}</p>
      <div v-if="indicadores.length" class="vista-crm__indicadores">
        <TarjetaKpi v-for="elemento in indicadores" :key="elemento.configuracion.widgetId" :configuracion="elemento.configuracion" :indicador="elemento.indicador" estado-carga="disponible" />
      </div>
      <GraficoEtapasCrm v-if="dashboard.datos.value?.etapas.length" :etapas="dashboard.datos.value.etapas" />
      <div v-if="distribuciones.length" class="vista-crm__graficos">
        <GraficoDistribucionCrm v-for="distribucion in distribuciones" :key="distribucion.id" :titulo="distribucion.titulo" :elementos="distribucion.elementos" />
      </div>
    </section>
    <section v-for="grupo in grupos" :key="grupo.id" class="vista-crm__grupo" :aria-labelledby="`crm-grupo-${grupo.id}`">
      <h2 :id="`crm-grupo-${grupo.id}`">{{ grupo.titulo }}</h2>
      <ul class="vista-crm__secciones">
        <li v-for="seccion in grupo.secciones" :key="seccion.id">
          <RouterLink class="vista-crm__enlace" :to="{ name: seccion.nombreRuta }">
            <IconoBase :nombre="seccion.icono" :tamano="19" />
            <span><strong>{{ seccion.titulo }}</strong><small>{{ seccion.descripcion }}</small></span>
          </RouterLink>
        </li>
      </ul>
    </section>
    <p class="vista-crm__nota">{{ t('crm.disponibilidad.descripcion') }}</p>
  </ContenedorPagina>
  <RouterView />
</template>

<style scoped>
.vista-crm { padding-block-end: var(--erp-espacio-6); }
.vista-crm__dashboard { display: grid; gap: var(--erp-separacion-elementos); }
.vista-crm__dashboard-encabezado { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--erp-espacio-2); }
.vista-crm__dashboard-encabezado h2, .vista-crm__dashboard-encabezado p { margin: 0; }
.vista-crm__dashboard-encabezado p, .vista-crm__estado { color: var(--erp-color-texto-secundario); }
.vista-crm__dashboard-encabezado button { min-height: var(--erp-altura-campo); padding-inline: var(--erp-espacio-3); border: 1px solid var(--erp-color-borde-control); border-radius: var(--erp-radio-md); color: var(--erp-color-texto); background: var(--erp-color-superficie); cursor: pointer; }
.vista-crm__indicadores { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr)); gap: var(--erp-espacio-2); }
.vista-crm__graficos { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr)); gap: var(--erp-espacio-2); }
.vista-crm__demostracion { width: fit-content; margin: 0; padding: var(--erp-espacio-1) var(--erp-espacio-2); border-radius: var(--erp-radio-sm); color: var(--erp-color-texto-secundario); background: var(--erp-color-superficie-secundaria); font-size: var(--erp-texto-sm); }
.vista-crm__contexto { display: grid; gap: var(--erp-espacio-1); min-width: 0; }
.vista-crm__contexto span, .vista-crm__nota { color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-sm); }
.vista-crm__contexto strong { overflow-wrap: anywhere; }
.vista-crm__grupo { display: grid; gap: var(--erp-espacio-2); }
.vista-crm__grupo h2 { margin: 0; font-size: var(--erp-texto-lg); }
.vista-crm__secciones { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr)); gap: var(--erp-espacio-2); margin: 0; padding: 0; list-style: none; }
.vista-crm__enlace { display: flex; min-height: 4.5rem; align-items: flex-start; gap: var(--erp-espacio-2); padding: var(--erp-padding-contenedor); border: var(--erp-borde-grosor) solid var(--erp-color-borde); border-radius: var(--erp-radio-tarjeta); color: var(--erp-color-texto); background: var(--erp-color-superficie); text-decoration: none; }
.vista-crm__enlace:hover { border-color: var(--erp-color-primario); }
.vista-crm__enlace:focus-visible { outline: 2px solid var(--erp-color-borde-activo); outline-offset: 2px; }
.vista-crm__enlace > :first-child { flex: 0 0 auto; color: var(--erp-color-primario); }
.vista-crm__enlace span { display: grid; min-width: 0; gap: var(--erp-espacio-1); }
.vista-crm__enlace small { color: var(--erp-color-texto-secundario); }
.vista-crm__nota { margin: 0; }
</style>
