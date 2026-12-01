<script setup>
// Solo para tablas HTML que controlan sus filas y usan identidades estables.
defineProps({ activo: { type: Boolean, default: true } })
</script>

<template>
  <TransitionGroup tag="tbody" name="erp-filas" :css="activo"><slot /></TransitionGroup>
</template>
