<script setup>
import { RouterLink } from 'vue-router'
import IconoBase from '../iconografia/IconoBase.vue'

defineProps({ modulo: { type: Object, required: true }, descripcion: String })
</script>

<template>
  <RouterLink class="acceso-rapido" :to="{ name: modulo.id }">
    <IconoBase :nombre="modulo.icono" :tamano="18" />
    <span>
      <strong>{{ modulo.titulo }}</strong>
      <small>{{ modulo.tituloEstado }}</small>
      <small v-if="descripcion">{{ descripcion }}</small>
    </span>
  </RouterLink>
</template>

<style scoped>
.acceso-rapido { display: flex; align-items: center; gap: var(--erp-separacion-elementos); min-height: var(--erp-altura-elemento-menu); padding: var(--erp-espacio-2); border: var(--erp-borde-grosor) solid var(--erp-color-borde); border-radius: var(--erp-radio-md); color: var(--erp-color-texto); text-decoration: none; }
.acceso-rapido:hover { background: var(--erp-color-superficie-secundaria); }
small { display: block; color: var(--erp-color-texto-secundario); }
@media (pointer: coarse) { .acceso-rapido { min-height: max(44px, var(--erp-altura-elemento-menu)); } }
</style>
