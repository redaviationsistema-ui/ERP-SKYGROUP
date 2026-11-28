<script setup>
import { computed, useSlots } from 'vue'

const propiedades = defineProps({
  alineacion: {
    type: String,
    default: 'final',
    validator: (valor) => ['inicio', 'centro', 'final', 'entre'].includes(valor),
  },
})

const espacios = useSlots()
const claseAlineacion = computed(() => `barra-acciones--${propiedades.alineacion}`)
</script>

<template>
  <div :class="['barra-acciones', claseAlineacion]" role="group">
    <div v-if="espacios.secundarias" class="barra-acciones__grupo barra-acciones__grupo--secundario">
      <slot name="secundarias" />
    </div>
    <div v-if="espacios.primarias || espacios.default" class="barra-acciones__grupo barra-acciones__grupo--principal">
      <slot name="primarias" />
      <slot />
    </div>
  </div>
</template>

<style scoped>
.barra-acciones { display: flex; flex-wrap: wrap; align-items: center; gap: var(--erp-separacion-elementos); min-width: 0; }
.barra-acciones--inicio { justify-content: flex-start; }
.barra-acciones--centro { justify-content: center; }
.barra-acciones--final { justify-content: flex-end; }
.barra-acciones--entre { justify-content: space-between; }
.barra-acciones__grupo { display: flex; flex-wrap: wrap; align-items: center; gap: var(--erp-separacion-elementos); min-width: 0; }
.barra-acciones__grupo--principal { margin-inline-start: auto; }
.barra-acciones--inicio .barra-acciones__grupo--principal, .barra-acciones--centro .barra-acciones__grupo--principal { margin-inline-start: 0; }
@media (max-width: 560px) { .barra-acciones--entre { justify-content: flex-start; } .barra-acciones__grupo { flex: 1 1 auto; } }
</style>
