<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import EstadoSolicitud from '../estados/EstadoSolicitud.vue'
import EsqueletoBase from '../estados/EsqueletoBase.vue'
import CargandoBase from '../estados/CargandoBase.vue'
import IconoBase from '../iconografia/IconoBase.vue'
import CeldaDatos from './CeldaDatos.vue'
import { esIdentificadorRecurso } from '../../contratos/recursos.contratos'
import { obtenerValorColumna, prepararColumnas } from '../../contratos/tablas.contratos'
import { leerCampo } from '../../utilidades/valores-formulario'

const propiedades = defineProps({
  registros: { type: Array, default: () => [] },
  columnas: { type: Array, required: true },
  etiqueta: String,
  propiedadIdentificador: { type: String, default: 'id' },
  obtenerIdentificador: Function,
  seleccionados: { type: Array, default: () => [] },
  modoSeleccion: { type: String, default: 'ninguna', validator: (valor) => ['ninguna', 'individual', 'multiple'].includes(valor) },
  ordenamiento: { type: Array, default: () => [] },
  cargando: Boolean,
  estado: String,
  error: Object,
  permitirReintentar: Boolean,
})
const emitir = defineEmits(['actualizarSeleccion', 'cambiarOrdenamiento', 'reintentar'])
const { t } = useI18n()
const columnasVisibles = computed(() => prepararColumnas(propiedades.columnas))
const estadoVisible = computed(() => propiedades.cargando ? 'cargando' : propiedades.error ? 'error' : propiedades.estado ?? 'exitoso')
const identificador = (registro) => propiedades.obtenerIdentificador
  ? propiedades.obtenerIdentificador(registro) : leerCampo(registro, propiedades.propiedadIdentificador)
const seleccion = computed(() => new Set(propiedades.seleccionados.filter(esIdentificadorRecurso)))
const disponibles = computed(() => new Set(propiedades.registros.map(identificador).filter(esIdentificadorRecurso)))
const cantidadPagina = computed(() => [...disponibles.value].filter((id) => seleccion.value.has(id)).length)
const todos = computed(() => disponibles.value.size > 0 && cantidadPagina.value === disponibles.value.size)

function seleccionarRegistro(id, marcado) {
  if (!disponibles.value.has(id)) return
  const nuevos = propiedades.modoSeleccion === 'individual' && marcado ? new Set() : new Set(seleccion.value)
  if (marcado) nuevos.add(id)
  else nuevos.delete(id)
  emitir('actualizarSeleccion', [...nuevos])
}

function seleccionarPagina(marcado) {
  const nuevos = new Set(seleccion.value)
  for (const id of disponibles.value) {
    if (marcado) nuevos.add(id)
    else nuevos.delete(id)
  }
  emitir('actualizarSeleccion', [...nuevos])
}

const direccion = (campo) => propiedades.ordenamiento.find((orden) => orden.campo === campo)?.direccion
const prioridad = (campo) => propiedades.ordenamiento.findIndex((orden) => orden.campo === campo)
function estilo(columna) {
  return { width: columna.ancho, minWidth: columna.anchoMinimo, textAlign: { inicio: 'start', centro: 'center', fin: 'end' }[columna.alineacion] }
}

const claveFila = (registro) => {
  const id = identificador(registro)
  return esIdentificadorRecurso(id) ? typeof id + ':' + id : registro
}
</script>

<template>
  <EstadoSolicitud
    class="tabla-datos"
    :estado="estadoVisible"
    :datos="registros"
    :error="error"
    :permitir-reintentar="permitirReintentar"
    conservar-datos
    @reintentar="emitir('reintentar')"
  >
    <template #default>
      <DataTable
        :value="registros"
        :data-key="claveFila"
        :row-class="(registro) => seleccion.has(identificador(registro)) ? 'tabla-datos__fila-seleccionada' : undefined"
        :table-props="{ 'aria-label': etiqueta || t('tabla.registros') }"
        :pt="{ tableContainer: { tabindex: 0, role: 'region', 'aria-label': etiqueta || t('tabla.registros') } }"
        lazy
      >
        <Column v-if="modoSeleccion !== 'ninguna'" column-key="__seleccion" style="width: 3rem">
          <template #header>
            <label v-if="modoSeleccion === 'multiple'" class="tabla-datos__control">
              <input
                type="checkbox"
                :aria-label="t('tabla.seleccionarPagina')"
                :checked="todos"
                :indeterminate.prop="cantidadPagina > 0 && !todos"
                :disabled="!disponibles.size"
                @change="seleccionarPagina($event.target.checked)"
              />
            </label>
            <span v-else class="sr-only">{{ t('acciones.seleccionar') }}</span>
          </template>
          <template #body="{ data }">
            <label class="tabla-datos__control">
              <input
                type="checkbox"
                :aria-label="t(seleccion.has(identificador(data)) ? 'tabla.deseleccionarRegistro' : 'tabla.seleccionarRegistro', { id: identificador(data) })"
                :checked="seleccion.has(identificador(data))"
                :disabled="!esIdentificadorRecurso(identificador(data))"
                @change="seleccionarRegistro(identificador(data), $event.target.checked)"
              />
            </label>
          </template>
        </Column>
        <Column
          v-for="columna in columnasVisibles"
          :key="columna.identificador"
          :column-key="columna.identificador"
          :header-style="estilo(columna)"
          :body-style="estilo(columna)"
          :pt="{ headerCell: { 'aria-sort': prioridad(columna.campo) === 0 ? (direccion(columna.campo) === 'asc' ? 'ascending' : 'descending') : undefined } }"
        >
          <template #header>
            <button
              v-if="columna.ordenable"
              class="tabla-datos__orden"
              type="button"
              :aria-label="t(columna.claveTitulo) + '. ' + t('tabla.' + (direccion(columna.campo) || 'sinOrden')) + (prioridad(columna.campo) >= 0 ? ' (' + (prioridad(columna.campo) + 1) + ')' : '')"
              @click="emitir('cambiarOrdenamiento', columna.campo)"
            >
              {{ t(columna.claveTitulo) }}
              <IconoBase v-if="direccion(columna.campo)" nombre="regresar" :tamano="14" :class="'tabla-datos__flecha--' + direccion(columna.campo)" />
              <small v-if="ordenamiento.length > 1 && prioridad(columna.campo) >= 0" aria-hidden="true">{{ prioridad(columna.campo) + 1 }}</small>
            </button>
            <span v-else>{{ t(columna.claveTitulo) }}</span>
          </template>
          <template #body="{ data, index }">
            <slot :name="'celda-' + columna.identificador" :registro="data" :valor="obtenerValorColumna(data, columna)" :columna="columna" :indice="index">
              <CeldaDatos :columna="columna" :valor="obtenerValorColumna(data, columna)" :registro="data" />
            </slot>
          </template>
        </Column>
        <Column v-if="$slots.acciones" column-key="__acciones" :header="t('tabla.acciones')">
          <template #body="{ data, index }"><slot name="acciones" :registro="data" :identificador="identificador(data)" :indice="index" /></template>
        </Column>
      </DataTable>
    </template>
    <template #cargando>
      <CargandoBase :mensaje="t('tabla.cargandoRegistros')" />
      <EsqueletoBase v-if="!registros.length" tipo="tabla" :columnas="columnasVisibles.length" />
    </template>
    <template v-if="$slots.vacio" #vacio><slot name="vacio" /></template>
    <template v-if="$slots.error" #error="alcance"><slot name="error" v-bind="alcance" /></template>
  </EstadoSolicitud>
</template>

<style scoped>
.tabla-datos { min-width: 0; grid-template-columns: minmax(0, 1fr); }
.tabla-datos :deep(.p-datatable) { min-width: 0; max-width: 100%; }
.tabla-datos :deep(.p-datatable-table-container) { max-width: 100%; overflow-x: auto; border: 1px solid var(--erp-color-borde); border-radius: var(--erp-radio-md); }
.tabla-datos :deep(.p-datatable-table) { min-width: 100%; width: max-content; font-size: var(--erp-texto-sm); }
.tabla-datos :deep(th), .tabla-datos :deep(td) { padding: var(--erp-celda-padding-vertical) var(--erp-celda-padding-horizontal); border-block-end: 1px solid var(--erp-color-borde); }
.tabla-datos :deep(th) { background: var(--erp-color-superficie-secundaria); color: var(--erp-color-texto); }
.tabla-datos :deep(tbody tr) { height: var(--erp-altura-fila); }
.tabla-datos :deep(.tabla-datos__fila-seleccionada > td) { background: var(--erp-color-superficie-secundaria); box-shadow: inset 0 -1px var(--erp-color-borde-activo); }
.tabla-datos__orden { display: inline-flex; align-items: center; gap: var(--erp-espacio-1); border: 0; background: transparent; font: inherit; font-weight: 600; color: inherit; cursor: pointer; }
.tabla-datos__flecha--asc { transform: rotate(90deg); }
.tabla-datos__flecha--desc { transform: rotate(-90deg); }
.tabla-datos__control { display: inline-grid; min-width: 24px; min-height: 24px; place-items: center; cursor: pointer; }
.tabla-datos__control input { accent-color: var(--erp-color-primario); }
.tabla-datos :deep(:focus-visible) { outline: 2px solid var(--erp-color-borde-activo); outline-offset: -2px; }
@media (pointer: coarse) {
  .tabla-datos__orden, .tabla-datos__control { min-height: 44px; }
  .tabla-datos__control { min-width: 44px; }
}
</style>
