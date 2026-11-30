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
    gridColumn: `span ${columnasWidget(widget)}`,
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
.cuadricula-panel { display: grid; grid-template-columns: repeat(var(--panel-columnas), minmax(0, 1fr)); align-items: stretch; gap: var(--erp-separacion-elementos); min-width: 0; }
.cuadricula-panel__elemento { min-width: 0; }
@media (max-width: 1024px) {
  .cuadricula-panel { --panel-columnas: 6 !important; }
  .cuadricula-panel__elemento[data-columnas='6'], .cuadricula-panel__elemento[data-columnas='7'], .cuadricula-panel__elemento[data-columnas='8'], .cuadricula-panel__elemento[data-columnas='9'], .cuadricula-panel__elemento[data-columnas='10'], .cuadricula-panel__elemento[data-columnas='11'], .cuadricula-panel__elemento[data-columnas='12'] { grid-column: 1 / -1 !important; }
}
@media (max-width: 640px) {
  .cuadricula-panel { --panel-columnas: 1 !important; }
  .cuadricula-panel__elemento { grid-column: 1 / -1 !important; grid-row: auto !important; }
}
</style>
