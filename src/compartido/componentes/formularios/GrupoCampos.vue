<script setup>
import { computed } from 'vue'
import SeccionBase from '@/compartido/componentes/estructura/SeccionBase.vue'

const propiedades = defineProps({ titulo: { type: String, default: '' }, descripcion: { type: String, default: '' }, columnas: { type: Number, default: 1, validator: (valor) => Number.isInteger(valor) && valor >= 1 && valor <= 4 }, separacion: { type: String, default: 'normal', validator: (valor) => ['compacta', 'normal', 'amplia'].includes(valor) } })
const columnasEstilo = computed(() => ({ '--columnas-grupo': propiedades.columnas }))
</script>

<template>
  <SeccionBase :titulo="titulo" :descripcion="descripcion">
    <template v-if="$slots.acciones" #acciones><slot name="acciones" /></template>
    <div class="grupo-campos" :class="`grupo-campos--${separacion}`" :style="columnasEstilo"><slot /></div>
    <template v-if="$slots.pie" #pie><slot name="pie" /></template>
  </SeccionBase>
</template>

<style scoped>
.grupo-campos { display: grid; grid-template-columns: minmax(0, 1fr); min-width: 0; }
.grupo-campos--compacta { gap: var(--erp-espacio-3); }
.grupo-campos--normal { gap: var(--erp-espacio-4); }
.grupo-campos--amplia { gap: var(--erp-espacio-6); }
@media (min-width: 640px) { .grupo-campos { grid-template-columns: repeat(var(--columnas-grupo), minmax(0, 1fr)); } }
</style>
