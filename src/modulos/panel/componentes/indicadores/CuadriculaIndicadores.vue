<script setup>
import CuadriculaPanel from '../CuadriculaPanel.vue'

defineProps({
  indicadores: { type: Array, default: () => [] },
})
</script>

<template>
  <div class="cuadricula-indicadores" data-testid="cuadricula-indicadores">
    <CuadriculaPanel :widgets="indicadores" :columnas="12">
      <template #widget="{ widget }">
        <slot name="indicador" :configuracion="widget" />
      </template>
    </CuadriculaPanel>
  </div>
</template>

<style scoped>
.cuadricula-indicadores { min-width: 0; }
@container (max-width: 72rem) {
  .cuadricula-indicadores :deep(.cuadricula-panel__elemento[data-columnas='2']) { --panel-span-responsivo: span 4; }
}
@container (max-width: 46rem) {
  .cuadricula-indicadores :deep(.cuadricula-panel__elemento[data-columnas='2']) { --panel-span-responsivo: span 6; }
}
</style>
