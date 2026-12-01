<script setup>
import { computed, defineAsyncComponent, h, onMounted, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import ContenedorPagina from '@/layouts/componentes/ContenedorPagina.vue'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import SeccionBase from '@/compartido/componentes/estructura/SeccionBase.vue'
import { useContextoEmpresarial } from '@/compartido/composables/useContextoEmpresarial'
import { useAutorizacion } from '@/compartido/composables/useAutorizacion'
import CuadriculaPanel from '../componentes/CuadriculaPanel.vue'
import EncabezadoPanel from '../componentes/EncabezadoPanel.vue'
import WidgetPanel from '../componentes/WidgetPanel.vue'
import TarjetaKpi from '../componentes/indicadores/TarjetaKpi.vue'
import CuadriculaIndicadores from '../componentes/indicadores/CuadriculaIndicadores.vue'
import GraficoEnCarga from '../componentes/graficos/GraficoEnCarga.vue'
import ActividadReciente from '../componentes/actividades/ActividadReciente.vue'
import TareasPendientes from '../componentes/tareas/TareasPendientes.vue'
import AlertasEmpresariales from '../componentes/alertas/AlertasEmpresariales.vue'
import AccesosRapidosPanel from '../componentes/accesos/AccesosRapidosPanel.vue'
import ResumenModulos from '../componentes/resumenes/ResumenModulos.vue'
import PanelPersonalizacion from '../componentes/personalizacion/PanelPersonalizacion.vue'
import FiltrosPanel from '../componentes/filtros/FiltrosPanel.vue'
import { seccionesPanel, widgetsPanel } from '../configuraciones/panel.configuracion'
import { useIndicadoresPanel } from '../composables/useIndicadoresPanel'
import { indicadoresPanel as definicionesIndicadores, indicadoresPorIdentificador } from '../configuraciones/indicadores.configuracion'
import { graficosPorIdentificador } from '../configuraciones/graficos.configuracion'
import { useGraficosPanel } from '../composables/useGraficosPanel'
import { useFiltrosPanel } from '../composables/useFiltrosPanel'
import { useOperacionesPanel } from '../composables/useOperacionesPanel'
import { useAccesosPanel } from '../composables/useAccesosPanel'
import { useResumenesPanel } from '../composables/useResumenesPanel'
import { usePersonalizacionPanel } from '../composables/usePersonalizacionPanel'
import EstadoBase from '@/compartido/componentes/estados/EstadoBase.vue'

const { t } = useI18n({ useScope: 'global' })
const contexto = useContextoEmpresarial()
const indicadoresPanel = useIndicadoresPanel()
const filtrosPanel = useFiltrosPanel()
const graficosDashboard = useGraficosPanel({ fuente: indicadoresPanel })
const operacionesDashboard = useOperacionesPanel({ fuente: indicadoresPanel })
const accesosDashboard = useAccesosPanel()
const resumenesDashboard = useResumenesPanel({ fuente: indicadoresPanel })
const autorizacion = useAutorizacion()
const identificadoresAutorizados = computed(() => widgetsPanel.filter((widget) => {
  if (widget.requiereContextoEmpresarial && !contextoConfirmado.value) return false
  if (widget.requisitosAutorizacion && !autorizacion.evaluar(widget.requisitosAutorizacion).autorizado) return false
  if (indicadoresPanel.identificadoresDenegados.value.includes(widget.id)) return false
  if (indicadoresPanel.graficosDenegados.value.includes(widget.id)) return false
  if (indicadoresPanel.operacionesDenegadas.value.includes(widget.id)) return false
  return true
}).map(({ id }) => id))
const personalizacion = usePersonalizacionPanel({ widgetsDisponibles: widgetsPanel, identificadoresAutorizados })
const ErrorCargaGrafico = {
  setup() {
    return () => h(EstadoBase, { etiqueta: t('panel.graficos.errorCarga'), variante: 'peligro' })
  },
}
const crearGraficoDiferido = (cargar) => defineAsyncComponent({
  loader: cargar,
  loadingComponent: GraficoEnCarga,
  errorComponent: ErrorCargaGrafico,
  delay: 0,
})
const componentesGraficos = Object.freeze({
  'grafico-resumen-ventas': crearGraficoDiferido(() => import('../componentes/graficos/GraficoVentas.vue')),
  'grafico-ingresos-egresos': crearGraficoDiferido(() => import('../componentes/graficos/GraficoFinanciero.vue')),
  'grafico-actividad-comercial': crearGraficoDiferido(() => import('../componentes/graficos/GraficoActividadComercial.vue')),
})
const componentesOperaciones = Object.freeze({
  'operacion-actividad-reciente': ActividadReciente,
  'operacion-tareas': TareasPendientes,
  'operacion-alertas': AlertasEmpresariales,
})
const contextoConfirmado = computed(() => contexto.existeContextoConfirmado.value)
const claveContextoConfirmado = computed(() => {
  const valor = contexto.contextoConfirmado.value
  return contextoConfirmado.value && valor
    ? `${valor.empresaId}:${valor.sucursalId ?? ''}:${valor.version ?? ''}:${contexto.zonaHorariaActiva.value ?? ''}`
    : null
})
const errorFiltros = computed(() => {
  if (filtrosPanel.validacion.value.success) return ''
  return filtrosPanel.validacion.value.code === 'sin-contexto'
    ? t('panel.filtros.sinContexto')
    : t('panel.filtros.rangoInvalido')
})
const distribucionVista = computed(() => {
  const preferencias = new Map(personalizacion.aplicada.value.widgets.map((widget) => [widget.identificador, widget]))
  return widgetsPanel
    .filter((widget) => identificadoresAutorizados.value.includes(widget.id))
    .map((widget) => ({ ...widget, ...(preferencias.get(widget.id) ?? {}), id: widget.id }))
})
const secciones = computed(() => seccionesPanel
  .map((seccion) => ({
    ...seccion,
    widgets: distribucionVista.value
      .filter((widget) => widget.area === seccion.id && widget.visible)
      .sort((primero, segundo) => primero.orden - segundo.orden),
  }))
  .filter(({ widgets }) => widgets.length > 0))
const configuracionIndicadores = computed(() => {
  const configuraciones = new Map(definicionesIndicadores.map((indicador) => [indicador.widgetId, indicador]))
  return distribucionVista.value
    .filter((widget) => widget.area === 'indicadores' && widget.visible)
    .sort((primero, segundo) => primero.orden - segundo.orden)
    .map((widget) => ({ ...configuraciones.get(widget.id), ...widget, identificador: widget.id, widgetId: widget.id }))
})
const indicadoresPendientes = computed(() => configuracionIndicadores.value.some(({ identificador }) => {
  const indicador = indicadoresPanel.obtenerIndicador(identificador)
  return !indicador || indicador.disponibilidad === 'noDisponible'
}))
const gruposPersonalizacion = computed(() => {
  const widgetBase = new Map(widgetsPanel.map((widget) => [widget.id, widget]))
  const preferencias = new Map((personalizacion.borrador.value?.widgets ?? []).map((widget) => [widget.identificador, widget]))
  return seccionesPanel.map((seccion) => ({
    seccion,
    widgets: personalizacion.widgetsConfigurables.value
      .filter((widget) => widget.area === seccion.id)
      .map((widget) => ({ ...widgetBase.get(widget.id), ...(preferencias.get(widget.id) ?? {}), id: widget.id }))
      .sort((primero, segundo) => primero.orden - segundo.orden),
  }))
})

function estadoWidget(widget) {
  const definicion = indicadoresPorIdentificador[widget.id]
  const indicador = definicion ? indicadoresPanel.obtenerIndicador(definicion.identificador) : null
  if (indicador) return indicador.disponibilidad === 'disponible' ? 'disponible' : 'noDisponible'
  if (!contextoConfirmado.value || widget.disponibilidad !== 'disponible') return 'noDisponible'
  return 'vacio'
}

function obtenerEstadoGrafico(widget) {
  return graficosDashboard.obtenerGrafico(widget.id)?.estado ?? 'noDisponible'
}

function obtenerOperacion(widget) {
  return operacionesDashboard.obtenerOperacion(widget.id)
}

function obtenerEstadoOperacion(widget) {
  if (widget.id === 'operacion-accesos-rapidos') return accesosDashboard.estado.value
  return obtenerOperacion(widget)?.estado ?? estadoWidget(widget)
}

function cambiarFiltros(valor) {
  const anterior = filtrosPanel.borrador.value
  if (valor.periodoId !== anterior.periodoId) filtrosPanel.seleccionarPeriodo(valor.periodoId)
  const actual = filtrosPanel.borrador.value
  if (valor.periodoId === 'personalizado'
    && (valor.fechaInicial !== actual.fechaInicial || valor.fechaFinal !== actual.fechaFinal)) {
    filtrosPanel.cambiarRango({ fechaInicial: valor.fechaInicial, fechaFinal: valor.fechaFinal })
  }
  if (valor.comparativa !== filtrosPanel.borrador.value.comparativa) filtrosPanel.seleccionarComparativa(valor.comparativa)
}

async function consultarPeriodo(periodo) {
  if (!periodo) return
  await indicadoresPanel.consultar(periodo)
}

let panelMontado = false
let huboContextoConfirmado = Boolean(claveContextoConfirmado.value)
watch(claveContextoConfirmado, (actual, anterior) => {
  if (actual === anterior || !actual) return
  if (huboContextoConfirmado || panelMontado) void consultarPeriodo(filtrosPanel.periodoAplicado.value)
  huboContextoConfirmado = true
})

function aplicarFiltros() {
  const resultado = filtrosPanel.aplicarFiltros()
  if (resultado.success) void consultarPeriodo(resultado.data)
}

function restablecerFiltros() {
  const resultado = filtrosPanel.restablecerFiltros()
  if (resultado.success) void consultarPeriodo(resultado.data)
}

function actualizarPanel() {
  const periodo = filtrosPanel.actualizarFechaActual()
  void consultarPeriodo(periodo)
}

onMounted(() => {
  panelMontado = true
  void consultarPeriodo(filtrosPanel.periodoAplicado.value)
})
</script>

<template>
  <ContenedorPagina class="vista-panel" data-testid="vista-panel">
    <EncabezadoPanel
      :actualizado-en="indicadoresPanel.actualizadoEn.value"
      :puede-personalizar="Boolean(personalizacion.claveAlmacenamiento.value)"
      @personalizar="personalizacion.iniciar()"
    >
      <template #filtros>
        <FiltrosPanel
          :model-value="filtrosPanel.borrador.value"
          :periodo-aplicado="filtrosPanel.resumenAplicado.value"
          :cargando="indicadoresPanel.cargando.value"
          :cambios-pendientes="filtrosPanel.hayCambiosPendientes.value"
          :puede-restablecer="filtrosPanel.puedeRestablecer.value"
          :error-validacion="errorFiltros"
          :contexto-disponible="contextoConfirmado && Boolean(filtrosPanel.zonaHoraria.value)"
          @update:model-value="cambiarFiltros"
          @aplicar="aplicarFiltros"
          @restablecer="restablecerFiltros"
          @actualizar="actualizarPanel"
        />
      </template>
      <template #acciones>
        <BotonBase
          v-if="indicadoresPanel.error.value"
          :etiqueta="t('acciones.reintentar')"
          icono="acciones.actualizar"
          apariencia="contorno"
          :cargando="indicadoresPanel.cargando.value"
          @click="indicadoresPanel.recargar()"
        />
      </template>
    </EncabezadoPanel>

    <div class="vista-panel__secciones">
      <SeccionBase
        v-for="seccion in secciones"
        :key="seccion.id"
        :titulo="t(seccion.claveTitulo)"
        :descripcion="t(seccion.claveDescripcion)"
        :data-testid="`seccion-panel-${seccion.id}`"
        class="vista-panel__seccion"
        :class="`vista-panel__seccion--${seccion.id}`"
      >
        <p v-if="seccion.id === 'indicadores' && indicadoresPendientes && !indicadoresPanel.cargando.value && !indicadoresPanel.error.value" class="vista-panel__nota">
          {{ t('panel.estados.integracionPendiente') }}
        </p>
        <CuadriculaIndicadores v-if="seccion.id === 'indicadores'" :indicadores="configuracionIndicadores">
          <template #indicador="{ configuracion }">
            <TarjetaKpi
              compacto
              :configuracion="configuracion"
              :indicador="indicadoresPanel.obtenerIndicador(configuracion.identificador)"
              :estado-carga="indicadoresPanel.estado.value"
              :error="indicadoresPanel.error.value"
              :actualizado-en="indicadoresPanel.actualizadoEn.value"
            />
          </template>
        </CuadriculaIndicadores>
        <CuadriculaPanel v-else-if="seccion.id === 'accesos'" :widgets="seccion.widgets" :columnas="12">
          <template #widget="{ widget }">
            <WidgetPanel
              compacto
              :titulo="t(widget.claveTitulo)"
              :descripcion="widget.claveDescripcion === 'panel.widgets.disponibilidadPendiente' ? '' : t(widget.claveDescripcion)"
              :icono="widget.icono"
              :estado="obtenerEstadoOperacion(widget)"
              :requisitos-autorizacion="widget.requisitosAutorizacion"
              :identificador-widget="widget.id"
              :tipo-widget="widget.tipo"
            >
              <AccesosRapidosPanel
                v-if="accesosDashboard.estado.value === 'disponible'"
                :accesos="accesosDashboard.accesos.value"
                :verificar-destino="accesosDashboard.puedeNavegar"
              />
            </WidgetPanel>
          </template>
        </CuadriculaPanel>
        <CuadriculaPanel v-else-if="seccion.id === 'resumenes'" :widgets="seccion.widgets" :columnas="12">
          <template #widget="{ widget }">
            <WidgetPanel
              compacto
              :titulo="t(widget.claveTitulo)"
              :descripcion="widget.claveDescripcion === 'panel.widgets.disponibilidadPendiente' ? '' : t(widget.claveDescripcion)"
              :icono="widget.icono"
              :estado="resumenesDashboard.estado.value"
              :error="resumenesDashboard.error.value"
              :requisitos-autorizacion="widget.requisitosAutorizacion"
              :identificador-widget="widget.id"
              :tipo-widget="widget.tipo"
            >
              <ResumenModulos
                v-if="resumenesDashboard.estado.value === 'disponible'"
                :resumenes="resumenesDashboard.resumenes.value"
                :parcial="resumenesDashboard.resumenes.value.some(({ parcial }) => parcial)"
              />
            </WidgetPanel>
          </template>
        </CuadriculaPanel>
        <CuadriculaPanel v-else-if="seccion.id === 'graficos'" :widgets="seccion.widgets" :columnas="12">
          <template #widget="{ widget }">
            <WidgetPanel
              compacto
              :titulo="t(widget.claveTitulo)"
              :descripcion="widget.claveDescripcion === 'panel.widgets.disponibilidadPendiente' ? '' : t(widget.claveDescripcion)"
              :icono="widget.icono"
              :estado="obtenerEstadoGrafico(widget)"
              :error="graficosDashboard.obtenerGrafico(widget.id)?.error || null"
              :requisitos-autorizacion="graficosPorIdentificador[widget.id]?.requisitosAutorizacion"
              :descripcion-no-disponible="graficosDashboard.obtenerGrafico(widget.id)?.descripcion || ''"
              :identificador-widget="widget.id"
              :tipo-widget="widget.tipo"
            >
              <component
                :is="componentesGraficos[widget.id]"
                v-if="obtenerEstadoGrafico(widget) === 'disponible' && componentesGraficos[widget.id]"
                :dato="graficosDashboard.obtenerGrafico(widget.id)"
                :titulo="t(widget.claveTitulo)"
              />
            </WidgetPanel>
          </template>
        </CuadriculaPanel>
        <CuadriculaPanel v-else :widgets="seccion.widgets" :columnas="12">
          <template #widget="{ widget }">
            <WidgetPanel
              compacto
              v-if="componentesOperaciones[widget.id]"
              :titulo="t(widget.claveTitulo)"
              :descripcion="widget.claveDescripcion === 'panel.widgets.disponibilidadPendiente' ? '' : t(widget.claveDescripcion)"
              :icono="widget.icono"
              :estado="obtenerEstadoOperacion(widget)"
              :error="obtenerOperacion(widget)?.error || null"
              :requisitos-autorizacion="widget.requisitosAutorizacion"
              :identificador-widget="widget.id"
              :tipo-widget="widget.tipo"
            >
              <component
                :is="componentesOperaciones[widget.id]"
                v-if="obtenerEstadoOperacion(widget) === 'disponible'"
                :dato="obtenerOperacion(widget)"
              />
            </WidgetPanel>
            <WidgetPanel
              compacto
              v-else
              :titulo="t(widget.claveTitulo)"
              :descripcion="widget.claveDescripcion === 'panel.widgets.disponibilidadPendiente' ? '' : t(widget.claveDescripcion)"
              :icono="widget.icono"
              :estado="estadoWidget(widget)"
              :error="indicadoresPanel.error.value"
              :requisitos-autorizacion="widget.requisitosAutorizacion"
              :identificador-widget="widget.id"
              :tipo-widget="widget.tipo"
              :indicador-disponible="Boolean(indicadoresPanel.obtenerIndicador(widget.id))"
              :estado-indicador="indicadoresPanel.obtenerIndicador(widget.id)?.disponibilidad || 'pendiente'"
            >
              <span v-if="estadoWidget(widget) === 'disponible'">{{ t('panel.estados.datosDisponibles') }}</span>
            </WidgetPanel>
          </template>
        </CuadriculaPanel>
      </SeccionBase>
    </div>
    <PanelPersonalizacion
      :model-value="personalizacion.abierta.value"
      :grupos="gruposPersonalizacion"
      :error-persistencia="personalizacion.errorPersistencia.value"
      @cancelar="personalizacion.cancelar()"
      @guardar="personalizacion.guardar()"
      @restablecer="personalizacion.restablecer()"
      @visibilidad="personalizacion.cambiarVisibilidad"
      @columnas="personalizacion.cambiarColumnas"
      @mover="personalizacion.mover"
      @reordenar="personalizacion.reordenar"
    />
  </ContenedorPagina>
</template>

<style scoped>
.vista-panel { max-inline-size: 112rem; --erp-color-texto: var(--erp-entorno-tinta); --erp-color-texto-secundario: var(--erp-entorno-secundario); }
.vista-panel__secciones { display: grid; gap: clamp(.85rem, 1.5vw, 1.5rem); min-width: 0; padding-block-end: 1rem; }
.vista-panel__seccion { min-width: 0; container-type: inline-size; }
.vista-panel__nota { margin: 0 0 .45rem; color: var(--erp-entorno-secundario); font-size: var(--erp-texto-xs); }
.vista-panel :deep(.seccion-base__encabezado h2) { letter-spacing: -.022em; }
.vista-panel :deep(.widget-panel) {
  align-content: start;
  gap: .58rem;
  padding: .85rem;
  border-color: var(--erp-entorno-borde);
  border-radius: .8rem;
  background: var(--erp-entorno-superficie);
  box-shadow: var(--erp-entorno-sombra);
}
.vista-panel :deep(.widget-panel .tarjeta-base__identidad) { align-items: center; gap: .55rem; }
.vista-panel :deep(.widget-panel .tarjeta-base__identidad > svg) {
  flex: none;
  box-sizing: content-box;
  padding: .36rem;
  border-radius: .45rem;
  background: var(--erp-corporativo-azul-acero);
  color: var(--erp-corporativo-blanco);
}
.vista-panel :deep(.widget-panel .tarjeta-base__textos h2) { font-size: var(--erp-texto-sm); }
.vista-panel :deep([data-tarjeta-kpi]) { container-type: inline-size; }
.vista-panel :deep(.valor-indicador__valor) { font-size: clamp(1.25rem, 1.75vw, 1.9rem); }
@container (max-width: 10.25rem) {
  .vista-panel :deep(.valor-indicador__valor) { font-size: 1.125rem; }
}
.vista-panel :deep(.widget-panel .tarjeta-base__textos p) { font-size: var(--erp-texto-xs); }
.vista-panel :deep(.widget-panel .estado-vacio) { display: flex; align-items: center; text-align: start; padding: .35rem 0; }
.vista-panel :deep(.acceso-rapido) { border-color: var(--erp-corporativo-dorado-oscuro); }
.vista-panel :deep(.boton-base:not(.p-button-danger)) {
  color: var(--erp-corporativo-azul-tinta);
  background: var(--erp-corporativo-blanco);
  border: 1px solid var(--erp-corporativo-dorado-oscuro);
}
.vista-panel :deep(.boton-base:not(.p-button-danger):not(:disabled):hover) { background: var(--erp-corporativo-azul-hielo); }
.vista-panel :deep([data-testid='aplicar-filtros']) { box-shadow: inset 0 0 0 1px var(--erp-corporativo-dorado); }
</style>
