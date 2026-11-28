<script setup>
import { computed } from 'vue'
import SeccionBase from '@/compartido/componentes/estructura/SeccionBase.vue'

const propiedades = defineProps({ titulo: { type: String, default: '' }, descripcion: { type: String, default: '' }, icono: String, responsivo: Boolean, columnas: { type: Number, default: 1, validator: (valor) => Number.isInteger(valor) && valor >= 1 && valor <= 4 }, separacion: { type: String, default: 'normal', validator: (valor) => ['compacta', 'normal', 'amplia'].includes(valor) } })
const columnasEstilo = computed(() => ({ '--columnas-grupo': propiedades.columnas }))
</script>

<template>
  <SeccionBase :titulo="titulo" :descripcion="descripcion" :icono="icono" :class="{ 'grupo-campos-contenedor': responsivo }">
    <template v-if="$slots.acciones" #acciones><slot name="acciones" /></template>
    <div class="grupo-campos" :class="responsivo ? 'grupo-campos--responsivo' : `grupo-campos--${separacion}`" :style="columnasEstilo"><slot /></div>
    <template v-if="$slots.pie" #pie><slot name="pie" /></template>
  </SeccionBase>
</template>

<style scoped>
.grupo-campos { display: grid; grid-template-columns: minmax(0, 1fr); min-width: 0; }
.grupo-campos--compacta { gap: var(--erp-espacio-3); }
.grupo-campos--normal { gap: var(--erp-espacio-4); }
.grupo-campos--amplia { gap: var(--erp-espacio-6); }
@media (min-width: 640px) { .grupo-campos:not(.grupo-campos--responsivo) { grid-template-columns: repeat(var(--columnas-grupo), minmax(0, 1fr)); } }
.grupo-campos-contenedor { container-type: inline-size; }
.grupo-campos--responsivo {
  --columnas-disponibles: 1;
  --columnas-activas: min(var(--columnas-grupo), var(--columnas-disponibles));
  grid-template-columns: repeat(var(--columnas-activas), minmax(0, 1fr));
  gap: var(--erp-separacion-elementos);
}
@container (min-width: 34rem) { .grupo-campos--responsivo { --columnas-disponibles: 2; } }
@container (min-width: 51rem) { .grupo-campos--responsivo { --columnas-disponibles: 3; } }
@container (min-width: 68rem) { .grupo-campos--responsivo { --columnas-disponibles: 4; } }
</style>
