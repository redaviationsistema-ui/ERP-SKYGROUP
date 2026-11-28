<script setup>
defineProps({ anchoMaximo: String })
</script>

<template>
  <div class="contenedor-pagina" :style="{ maxInlineSize: anchoMaximo }">
    <slot />
  </div>
</template>

<style scoped>
.contenedor-pagina {
  display: grid;
  align-content: start;
  gap: var(--erp-separacion-elementos);
  inline-size: 100%;
  min-inline-size: 0;
  margin-inline: auto;
}
</style>
