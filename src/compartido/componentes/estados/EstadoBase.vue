<script setup>
import IconoBase from '@/compartido/componentes/iconografia/IconoBase.vue'
import { VARIANTES_COMPONENTES } from '@/compartido/contratos/componentes.contratos'

defineProps({
  etiqueta: { type: String, required: true },
  variante: { type: String, default: 'neutro', validator: (valor) => VARIANTES_COMPONENTES.includes(valor) },
  icono: { type: String, default: '' },
})
</script>

<template>
  <span class="estado-base" :class="`estado-base--${variante}`">
    <IconoBase v-if="icono" :nombre="icono" :tamano="15" />
    <span>{{ etiqueta }}</span>
  </span>
</template>

<style scoped>
.estado-base { display: inline-flex; max-width: 100%; min-height: 24px; align-items: center; gap: var(--erp-espacio-1); padding: 2px var(--erp-espacio-2); border: var(--erp-borde-grosor) solid currentColor; border-radius: 999px; color: var(--erp-color-texto-secundario); background: var(--erp-color-superficie-secundaria); font-size: var(--erp-texto-xs); font-weight: 600; line-height: 1.3; overflow-wrap: anywhere; }
.estado-base--primario { color: var(--erp-color-primario); }
.estado-base--secundario, .estado-base--neutro { color: var(--erp-color-secundario); }
.estado-base--exito { color: var(--erp-color-correcto); }
.estado-base--advertencia { color: var(--erp-color-advertencia); }
.estado-base--peligro { color: var(--erp-color-error); }
.estado-base--informacion { color: var(--erp-color-informacion); }
</style>
