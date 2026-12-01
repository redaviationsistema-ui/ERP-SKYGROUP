<script setup>
import { computed } from 'vue'

const propiedades = defineProps({
  widgets: { type: Array, default: () => [] },
  columnas: { type: Number, default: 12, validator: (valor) => Number.isSafeInteger(valor) && valor > 0 && valor <= 12 },
})

const widgetsOrdenados = computed(() => propiedades.widgets
  .filter((widget) => widget && widget.visible !== false)
  .slice()
  .sort((primero, segundo) => primero.orden - segundo.orden))

function columnasWidget(widget) {
  const columnas = widget?.dimensiones?.columnas
  return Number.isSafeInteger(columnas) ? Math.max(1, Math.min(columnas, propiedades.columnas)) : propiedades.columnas
}

function estiloWidget(widget) {
  return {
    '--panel-span-configurado': `span ${columnasWidget(widget)}`,
    gridRow: `span ${Math.max(1, Number.isSafeInteger(widget?.dimensiones?.filas) ? widget.dimensiones.filas : 1)}`,
  }
}
</script>

<template>
  <div
    class="cuadricula-panel"
    :style="{ '--panel-columnas': propiedades.columnas }"
    data-testid="cuadricula-panel"
  >
    <div
      v-for="widget in widgetsOrdenados"
      :key="widget.id"
      class="cuadricula-panel__elemento"
      :style="estiloWidget(widget)"
      :data-widget="widget.id"
      :data-columnas="columnasWidget(widget)"
    >
      <slot name="widget" :widget="widget" />
    </div>
  </div>
</template>

<style scoped>
.cuadricula-panel { display: grid; grid-template-columns: repeat(var(--panel-columnas-visibles, var(--panel-columnas)), minmax(0, 1fr)); align-items: stretch; gap: var(--erp-separacion-elementos); min-width: 0; }
.cuadricula-panel__elemento { min-width: 0; grid-column: var(--panel-span-responsivo, var(--panel-span-configurado)); }
@container (max-width: 46rem) {
  .cuadricula-panel__elemento[data-columnas='3'],
  .cuadricula-panel__elemento[data-columnas='4'] { --panel-span-responsivo: span 6; }
}
@container (max-width: 34rem) {
  .cuadricula-panel { --panel-columnas-visibles: 1; }
  .cuadricula-panel > .cuadricula-panel__elemento { grid-column: 1 / -1; }
}
</style>
