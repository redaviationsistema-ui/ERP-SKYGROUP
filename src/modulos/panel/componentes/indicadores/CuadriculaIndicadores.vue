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
@media (min-width: 641px) and (max-width: 1024px) {
  .cuadricula-indicadores :deep(.cuadricula-panel__elemento) { grid-column: span 3 !important; }
}
</style>
