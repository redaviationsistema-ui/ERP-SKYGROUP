<script setup>
defineProps({ etiqueta: { type: String, default: 'div' }, escalonado: Boolean })
function preparar(elemento) {
  const indice = Number(elemento.dataset.indiceMovimiento ?? 0)
  elemento.style.setProperty('--retraso-entrada', `min(calc(${Math.max(0, indice)} * var(--retraso-escalonado)), var(--retraso-maximo))`)
}
</script>

<template>
  <TransitionGroup :tag="etiqueta" name="erp-grupo" :appear="escalonado" @before-enter="preparar">
    <slot />
  </TransitionGroup>
</template>
