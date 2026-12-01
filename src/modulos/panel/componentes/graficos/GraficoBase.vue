<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  DoughnutController,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js'
import { useMovimientoReducido, duracionMovimiento } from '@/compartido/composables/useMovimientoReducido'
import { useI18n } from 'vue-i18n'
import { useFormatosRegionales } from '@/compartido/composables/useFormatosRegionales'
import { presentarValorIndicador } from '../../utilidades/presentarIndicador'

Chart.register(ArcElement, BarController, BarElement, CategoryScale, DoughnutController, Legend, LinearScale, LineController, LineElement, PointElement, Tooltip)

const propiedades = defineProps({
  corporativo: Boolean,
  compacto: { type: Boolean, default: false },
  tipo: { type: String, required: true, validator: (valor) => ['linea', 'barras', 'circular', 'dona'].includes(valor) },
  etiquetas: { type: Array, default: () => [] },
  series: { type: Array, default: () => [] },
  filas: { type: Array, default: () => [] },
  titulo: { type: String, required: true },
  etiquetaAccesible: { type: String, required: true },
})

const canvas = ref(null)
const reducido = useMovimientoReducido()
const formatos = useFormatosRegionales()
const revisionTema = ref(0)
const { t, te } = useI18n({ useScope: 'global' })
let instancia = null
let observarTema = null
let dibujo = null

const seriesConPeriodo = computed(() => propiedades.series.filter((serie) => serie.periodo?.fechaInicial && serie.periodo?.fechaFinal))

function presentarPeriodo(periodo) {
  return `${formatos.formatearFecha(periodo.fechaInicial, 'short')} – ${formatos.formatearFecha(periodo.fechaFinal, 'short')}`
}

function presentarUnidad(unidad) {
  if (!unidad) return ''
  const clave = `panel.kpi.${unidad}`
  return te(clave) ? t(clave) : unidad
}

function presentarFila(fila) {
  const presentacion = presentarValorIndicador({ valor: fila.valor, tipo: fila.tipoDato, moneda: fila.moneda, unidad: fila.unidad, formatos })
  return fila.tipoDato === 'monetario' || !fila.unidad ? presentacion.texto : `${presentacion.texto} ${presentarUnidad(fila.unidad)}`
}

const tipoChart = computed(() => ({ linea: 'line', barras: 'bar', circular: 'pie', dona: 'doughnut' })[propiedades.tipo])
const paleta = computed(() => {
  void revisionTema.value
  if (typeof document === 'undefined') return ['#1e3a5f', '#0369a1', '#64748b', '#b45309', '#15803d', '#7c3aed']
  const estilos = getComputedStyle(document.documentElement)
  if (document.documentElement.classList.contains('tema-oscuro')) {
    return ['--erp-grafica-1', '--erp-grafica-2', '--erp-grafica-3', '--erp-grafica-4', '--erp-grafica-5']
      .map((token, indice) => estilos.getPropertyValue(token).trim() || ['#c9a45c', '#80b5e8', '#6196ce', '#e8c77f', '#cbd5e1'][indice])
  }
  if (propiedades.corporativo) {
    return ['--erp-corporativo-azul-tinta', '--erp-corporativo-azul-medio', '--erp-corporativo-dorado', '--erp-corporativo-plata']
      .map((token) => estilos.getPropertyValue(token).trim())
  }
  return ['--erp-color-primario', '--erp-color-informacion', '--erp-color-secundario', '--erp-color-advertencia', '--erp-color-correcto', '--erp-color-error']
    .map((token) => estilos.getPropertyValue(token).trim())
    .map((color, indice) => color || ['#1e3a5f', '#0369a1', '#64748b', '#b45309', '#15803d', '#b91c1c'][indice])
})
const tipoDato = computed(() => propiedades.series[0]?.tipoDato ?? 'numerico')
const moneda = computed(() => propiedades.series[0]?.moneda ?? null)
const valoresChart = computed(() => propiedades.series.map((serie, indice) => {
  const color = paleta.value[indice % paleta.value.length]
  return {
    label: serie.etiqueta,
    data: [...serie.valores],
    valoresOriginales: [...serie.valoresOriginales],
    tipoDato: serie.tipoDato,
    moneda: serie.moneda,
    unidad: serie.unidad,
    backgroundColor: propiedades.tipo === 'dona' || propiedades.tipo === 'circular' ? paleta.value : color,
    borderColor: color,
    borderWidth: propiedades.tipo === 'dona' || propiedades.tipo === 'circular' ? 2 : 2,
    borderDash: serie.comparativa ? [6, 4] : [],
    borderRadius: propiedades.tipo === 'barras' ? 3 : 0,
    pointRadius: propiedades.tipo === 'linea' ? 2 : undefined,
    pointHoverRadius: propiedades.tipo === 'linea' ? 5 : undefined,
    tension: propiedades.tipo === 'linea' ? 0.25 : undefined,
    fill: false,
  }
}))
const opcionesChart = computed(() => {
  void revisionTema.value
  const estilos = typeof document === 'undefined' ? null : getComputedStyle(document.documentElement)
  const oscuro = typeof document !== 'undefined' && document.documentElement.classList.contains('tema-oscuro')
  const texto = (oscuro || propiedades.compacto || propiedades.corporativo) ? estilos?.getPropertyValue('--erp-color-texto').trim() || paleta.value[2] : paleta.value[2]
  const rejilla = estilos?.getPropertyValue('--erp-color-borde').trim() || `${paleta.value[2]}33`
  const cantidadesEnteras = propiedades.compacto && propiedades.series.length > 0
    && propiedades.series.every((serie) => serie.tipoDato === 'cantidad' && serie.valores.every((valor) => valor == null || Number.isInteger(valor)))
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    interaction: { mode: 'nearest', intersect: propiedades.tipo === 'dona' || propiedades.tipo === 'circular' },
    plugins: {
      legend: { display: true, position: 'bottom', labels: { color: texto, usePointStyle: true, boxWidth: 8, padding: propiedades.compacto ? 8 : 16, ...(propiedades.compacto ? { font: { size: 11 } } : {}) } },
      tooltip: {
        ...(oscuro ? {
          backgroundColor: estilos.getPropertyValue('--erp-color-superficie').trim(),
          titleColor: texto, bodyColor: texto, borderColor: rejilla, borderWidth: 1,
        } : {}),
        callbacks: {
          label(contexto) {
            const valor = contexto.dataset.valoresOriginales?.[contexto.dataIndex]
            if (valor === null || valor === undefined) return `${contexto.dataset.label}: ${t('panel.graficos.valorNoDisponible')}`
            const presentacion = presentarValorIndicador({
              valor,
              tipo: contexto.dataset.tipoDato ?? tipoDato.value,
              moneda: contexto.dataset.moneda ?? moneda.value,
              unidad: contexto.dataset.unidad,
              formatos,
            })
            const serie = propiedades.tipo === 'dona' || propiedades.tipo === 'circular' ? contexto.label : contexto.dataset.label
            const unidad = contexto.dataset.tipoDato === 'monetario' ? '' : presentarUnidad(contexto.dataset.unidad)
            return `${serie}: ${presentacion.texto}${unidad ? ` ${unidad}` : ''}`
          },
        },
      },
    },
    ...(propiedades.tipo === 'dona' || propiedades.tipo === 'circular' ? {} : {
      scales: {
        x: { ticks: { color: texto, maxRotation: 0, autoSkip: true }, grid: { display: false } },
        y: {
          beginAtZero: true,
          ticks: {
            color: texto,
            ...(cantidadesEnteras ? { precision: 0 } : {}),
            callback(valor) {
              if (tipoDato.value === 'monetario' && moneda.value) return formatos.formatearMoneda(Number(valor), moneda.value)
              return formatos.formatearNumero(Number(valor))
            },
          },
          grid: { color: oscuro || propiedades.compacto ? rejilla : `${paleta.value[2]}33` },
        },
      },
    }),
  }
})

function destruirInstancia() {
  dibujo?.cancel()
  dibujo = null
  instancia?.destroy()
  instancia = null
}

function actualizarInstancia() {
  if (!canvas.value || typeof document === 'undefined') return
  if (instancia && instancia.config.type !== tipoChart.value) destruirInstancia()
  if (!instancia) {
    Chart.getChart(canvas.value)?.destroy()
    const duracion = duracionMovimiento(propiedades.tipo === 'linea' ? '--movimiento-grafica' : '--movimiento-contador')
    const opciones = !reducido.value && duracion && propiedades.tipo === 'barras'
      ? { ...opcionesChart.value, animation: { duration: duracion, easing: 'easeOutCubic' } }
      : opcionesChart.value
    instancia = new Chart(canvas.value, {
      type: tipoChart.value,
      data: { labels: [...propiedades.etiquetas], datasets: valoresChart.value },
      options: opciones,
    })
    if (propiedades.tipo === 'linea' && duracion && !reducido.value) {
      dibujo = canvas.value.animate?.([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }],
        { duration: duracion, easing: 'ease-out' })
    }
    return
  }
  instancia.data.labels = [...propiedades.etiquetas]
  instancia.data.datasets = valoresChart.value
  instancia.options = opcionesChart.value
  instancia.update('none')
}

watch(reducido, (activo) => {
  if (!activo || !instancia) return
  dibujo?.cancel()
  instancia.stop()
  instancia.options = opcionesChart.value
  instancia.update('none')
})
watch(() => [propiedades.compacto, propiedades.tipo, propiedades.etiquetas, propiedades.series, revisionTema.value, formatos.idioma.value], () => {
  void nextTick(actualizarInstancia)
}, { deep: true, flush: 'post' })

onMounted(() => {
  void nextTick(actualizarInstancia)
  if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
    observarTema = new MutationObserver(() => { revisionTema.value += 1 })
    observarTema.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  }
})
onBeforeUnmount(() => {
  observarTema?.disconnect()
  destruirInstancia()
})
</script>

<template>
  <div class="grafico-base" :class="{ 'grafico-base--compacto': compacto }" :data-tipo-grafico="tipo" data-testid="grafico-base">
    <ul v-if="seriesConPeriodo.length" class="grafico-base__periodos" :aria-label="t('panel.graficos.periodosSeries')">
      <li v-for="serie in seriesConPeriodo" :key="serie.identificador">
        <span>{{ serie.etiqueta }}:</span> {{ presentarPeriodo(serie.periodo) }}
      </li>
    </ul>
    <div class="grafico-base__lienzo" role="img" :aria-label="etiquetaAccesible">
      <canvas ref="canvas" aria-hidden="true" />
    </div>
    <details class="grafico-base__alternativa">
      <summary>{{ t('panel.graficos.consultarTabla') }}</summary>
      <div class="grafico-base__tabla-contenedor erp-detalle-fila">
        <table>
          <caption>{{ titulo }}</caption>
          <thead>
            <tr>
              <th scope="col">{{ t('panel.graficos.serie') }}</th>
              <th scope="col">{{ t('panel.graficos.etiqueta') }}</th>
              <th scope="col">{{ t('panel.graficos.valor') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(fila, indice) in filas" :key="`${fila.serie}-${fila.etiqueta}-${indice}`">
              <th scope="row">{{ fila.serie }}</th>
              <td>{{ fila.etiqueta }}</td>
              <td>{{ presentarFila(fila) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </details>
  </div>
</template>

<style scoped>
.grafico-base { display: grid; gap: var(--erp-espacio-2); min-width: 0; }
.grafico-base__periodos { display: flex; flex-wrap: wrap; gap: var(--erp-espacio-1) var(--erp-espacio-4); margin: 0; padding: 0; color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-xs); list-style: none; }
.grafico-base__periodos span { color: var(--erp-color-texto); font-weight: 600; }
.grafico-base__lienzo { position: relative; width: 100%; min-width: 0; min-height: 15rem; max-height: 24rem; aspect-ratio: 16 / 9; }
.grafico-base__lienzo canvas { display: block; width: 100%; height: 100%; }
.grafico-base__alternativa { color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-xs); }
.grafico-base__alternativa summary { width: fit-content; min-height: 2rem; padding-block: var(--erp-espacio-1); cursor: pointer; text-decoration: underline; text-underline-offset: 0.18em; }
.grafico-base__alternativa summary:focus-visible { outline: 2px solid var(--erp-color-borde-activo); outline-offset: 2px; }
.grafico-base__tabla-contenedor { max-width: 100%; overflow-x: auto; }
.grafico-base__tabla-contenedor table { width: 100%; border-collapse: collapse; text-align: start; }
.grafico-base__tabla-contenedor caption { padding: var(--erp-espacio-2); color: var(--erp-color-texto); font-weight: 600; text-align: start; }
.grafico-base__tabla-contenedor th, .grafico-base__tabla-contenedor td { padding: var(--erp-espacio-2); border-block-start: var(--erp-borde-grosor) solid var(--erp-color-borde); text-align: start; overflow-wrap: anywhere; }
@media (max-width: 640px) { .grafico-base__lienzo { min-height: 12rem; aspect-ratio: 4 / 3; } }
.grafico-base--compacto .grafico-base__lienzo { height: clamp(14rem, 23vw, 19rem); min-height: 0; max-height: none; aspect-ratio: auto; }
.grafico-base--compacto[data-tipo-grafico="dona"] .grafico-base__lienzo { height: 16rem; }
</style>
