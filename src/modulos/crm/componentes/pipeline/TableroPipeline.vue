<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import PaginacionBase from '@/compartido/componentes/paginacion/PaginacionBase.vue'
import { useFormatosRegionales } from '@/compartido/composables/useFormatosRegionales'
import { usePipeline } from '../../composables/usePipeline'
import EncabezadoPipeline from './EncabezadoPipeline.vue'
import FiltrosPipeline from './FiltrosPipeline.vue'
import ColumnaPipeline from './ColumnaPipeline.vue'

const pipeline = usePipeline()
const formatos = useFormatosRegionales()
const { t } = useI18n({ useScope: 'global' })
const contenedor = ref(null)
const errorArrastre = ref(false)
let instanciasSortable = []
let montado = false
let inicializacion = 0
const mensajeResultado = computed(() => {
  const resultado = pipeline.resultadoMutacion.value
  if (resultado?.tipo === 'confirmada') return t('crm.pipeline.cambioConfirmado')
  if (resultado?.tipo === 'rechazada') return t('crm.pipeline.transicionNoConfirmada')
  if (resultado?.tipo === 'incierto') return t('crm.pipeline.cambioNoConfirmado')
  return ''
})

function destruirSortable() {
  instanciasSortable.forEach((instancia) => instancia.destroy())
  instanciasSortable = []
}

async function habilitarSortable() {
  const turno = ++inicializacion
  destruirSortable()
  if (!montado || !pipeline.puedeEscribir.value || !pipeline.catalogoDisponible.value || !contenedor.value) return
  try {
    const { default: Sortable } = await import('sortablejs')
    if (!montado || turno !== inicializacion || !contenedor.value) return
    const animacion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0 : 120
    instanciasSortable = [...contenedor.value.querySelectorAll('[data-pipeline-etapa]')].map((columna) => Sortable.create(columna, {
      animation: animacion,
      draggable: '[data-oportunidad-id]',
      handle: '.tarjeta-oportunidad__asa',
      group: { name: 'pipeline-oportunidades', pull: true, put: true },
      onMove: (evento) => {
        const origen = evento.from?.dataset.pipelineEtapa
        const destino = evento.to?.dataset.pipelineEtapa
        const identificador = evento.dragged?.dataset.oportunidadId
        return Boolean(pipeline.puedeEscribir.value && origen && destino && origen !== destino
          && !pipeline.operacionesEnCurso.value.has(String(identificador))
          && pipeline.transicionesDesde(origen).some((etapa) => String(etapa.id) === String(destino)))
      },
      onEnd: (evento) => {
        const identificador = evento.item?.dataset.oportunidadId
        const origen = evento.from?.dataset.pipelineEtapa
        const destino = evento.to?.dataset.pipelineEtapa
        if (!identificador || !origen || !destino) { void pipeline.cargar(); return }
        if (origen === destino) { void pipeline.cargar(); return }
        void pipeline.cambiarEtapa(identificador, origen, destino)
      },
    }))
  } catch {
    errorArrastre.value = true
    destruirSortable()
  }
}

onMounted(() => { montado = true; void habilitarSortable() })
watch(() => [pipeline.puedeEscribir.value, pipeline.catalogoDisponible.value, pipeline.columnas.value.length], () => { void habilitarSortable() }, { flush: 'post' })
onBeforeUnmount(() => { montado = false; inicializacion += 1; destruirSortable() })

function cambiarEtapa(...argumentos) { void pipeline.cambiarEtapa(...argumentos) }
function cambiarPagina() { void pipeline.cargar() }
function reconciliar() { void pipeline.cargar({ reconciliar: true }) }
</script>

<template>
  <section class="tablero-pipeline" data-testid="tablero-pipeline">
    <EncabezadoPipeline :cargando="pipeline.consulta.coleccion.cargando.value" :deshabilitado="!pipeline.disponible.value" @actualizar="pipeline.cargar" />
    <p v-if="pipeline.demostracion.value" class="tablero-pipeline__demostracion" role="status">{{ t('crm.empresas.demostracion') }}</p>
    <p v-if="!pipeline.disponible.value" class="tablero-pipeline__aviso" role="status">{{ t('crm.pipeline.noDisponible') }}</p>
    <p v-else-if="pipeline.errorCatalogo.value" class="tablero-pipeline__aviso" role="alert">{{ t('crm.pipeline.catalogoNoDisponible') }}</p>
    <template v-else-if="pipeline.catalogoDisponible.value">
      <FiltrosPipeline :consulta="pipeline.consulta" :etapas="pipeline.etapas.value" :lineas="pipeline.catalogoLineas.lineas.value" :deshabilitado="pipeline.consulta.coleccion.cargando.value" />
      <p v-if="pipeline.parcial.value" class="tablero-pipeline__parcial" role="status">{{ t('crm.pipeline.resultadosParciales', { visibles: pipeline.registros.value.length, total: pipeline.totalRegistros.value }) }}</p>
      <p v-else-if="pipeline.totalRegistros.value !== undefined" class="tablero-pipeline__parcial" role="status">{{ t('crm.pipeline.totalConfirmado', { total: pipeline.totalRegistros.value }) }}</p>
      <p v-if="pipeline.consulta.coleccion.error.value" class="tablero-pipeline__aviso" role="alert">{{ t('crm.pipeline.errorConsulta') }}</p>
      <p v-if="mensajeResultado" :role="pipeline.resultadoMutacion.value?.tipo === 'rechazada' || pipeline.resultadoMutacion.value?.tipo === 'incierto' ? 'alert' : 'status'">{{ mensajeResultado }}</p>
      <div v-if="pipeline.operacionesInciertas.value.size" class="tablero-pipeline__reconciliar">
        <p role="alert">{{ t('crm.pipeline.resultadoIncierto') }}</p>
        <button type="button" @click="reconciliar">{{ t('crm.pipeline.reconciliar') }}</button>
      </div>
      <p v-if="errorArrastre" class="tablero-pipeline__nota">{{ t('crm.pipeline.arrastreNoDisponible') }}</p>
      <p v-else-if="pipeline.puedeEscribir.value" class="tablero-pipeline__nota">{{ t('crm.pipeline.alternativaAccesible') }}</p>
      <div ref="contenedor" class="tablero-pipeline__columnas" :aria-label="t('crm.pipeline.titulo')">
        <ColumnaPipeline v-for="columna in pipeline.columnas.value" :key="columna.id" :etapa="columna" :nombre-linea="pipeline.catalogoLineas.nombreLinea" :cargando="pipeline.consulta.coleccion.cargando.value" :error="pipeline.consulta.coleccion.error.value" :sin-registros-globales="pipeline.totalRegistros.value === 0" :parcial="pipeline.parcial.value" :idioma="formatos.idioma.value" :puede-cambiar="pipeline.puedeEscribir.value" :operaciones-en-curso="pipeline.operacionesEnCurso.value" :operaciones-inciertas="pipeline.operacionesInciertas.value" :transiciones-desde="pipeline.transicionesDesde" @cambiar-etapa="cambiarEtapa" />
      </div>
      <PaginacionBase :modelo="pipeline.consulta.paginacion" :deshabilitado="pipeline.consulta.coleccion.cargando.value" @cambiar="cambiarPagina" />
    </template>
  </section>
</template>

<style scoped>
.tablero-pipeline { display: grid; gap: var(--erp-separacion-elementos); min-width: 0; }
.tablero-pipeline__demostracion, .tablero-pipeline__aviso, .tablero-pipeline__parcial, .tablero-pipeline__nota { margin: 0; color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-sm); }
.tablero-pipeline__demostracion { width: fit-content; padding: var(--erp-espacio-1) var(--erp-espacio-2); border-radius: var(--erp-radio-sm); background: var(--erp-color-superficie-secundaria); }
.tablero-pipeline__columnas { display: flex; align-items: stretch; gap: var(--erp-espacio-3); min-width: 0; overflow-x: auto; padding: 0 0 var(--erp-espacio-2); }
.tablero-pipeline__reconciliar { display: flex; flex-wrap: wrap; align-items: center; gap: var(--erp-espacio-2); }
.tablero-pipeline__reconciliar p { margin: 0; }
.tablero-pipeline__reconciliar button { min-height: var(--erp-altura-campo); border: 1px solid var(--erp-color-borde-control); border-radius: var(--erp-radio-md); padding-inline: var(--erp-espacio-3); color: var(--erp-color-texto); background: var(--erp-color-superficie); }
@media (prefers-reduced-motion: reduce) { .tablero-pipeline *, .tablero-pipeline *::before, .tablero-pipeline *::after { scroll-behavior: auto !important; transition-duration: 0.01ms !important; animation-duration: 0.01ms !important; } }
</style>
