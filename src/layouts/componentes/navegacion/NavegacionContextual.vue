<script setup>
import Breadcrumbs from './Breadcrumbs.vue'
</script>

<template>
  <div class="navegacion-contextual" data-movimiento="slide-left">
    <Breadcrumbs />
    <slot name="accionesModulo" />
    <slot name="navegacionSecundaria" />
    <slot name="pestanas" />
    <slot name="accionesPagina" />
  </div>
</template>

<style scoped>
.navegacion-contextual { display: flex; flex-wrap: wrap; align-items: center; gap: var(--erp-separacion-elementos); max-width: 1100px; margin-inline: auto; }
.navegacion-contextual:not(:empty) { margin-block-end: var(--erp-separacion-elementos); }
</style>
