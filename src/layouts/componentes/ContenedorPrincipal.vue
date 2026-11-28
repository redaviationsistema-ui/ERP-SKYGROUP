<script setup>
import { useTemplateRef } from 'vue'

const contenido = useTemplateRef('contenido')

function enfocar() {
  contenido.value?.focus({ preventScroll: true })
}

function restablecerDesplazamiento() {
  if (contenido.value) contenido.value.scrollTop = 0
}

defineExpose({ enfocar, restablecerDesplazamiento })
</script>

<template>
  <main id="contenido-principal" ref="contenido" class="contenedor-principal" tabindex="-1">
    <slot />
  </main>
</template>

<style scoped>
.contenedor-principal {
  min-width: 0;
  min-height: 0;
  padding: var(--erp-padding-contenedor);
  overflow: auto;
  overflow-wrap: anywhere;
}
.contenedor-principal:focus-visible { outline: 2px solid var(--erp-color-borde-activo); outline-offset: -2px; }
</style>
