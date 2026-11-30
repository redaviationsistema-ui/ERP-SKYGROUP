<script setup>
import { RouterLink } from 'vue-router'
import IconoBase from '../iconografia/IconoBase.vue'

const propiedades = defineProps({
  modulo: { type: Object, required: true },
  descripcion: String,
  verificarDestino: { type: Function, default: null },
})

function verificarAcceso(evento) {
  if (propiedades.verificarDestino && propiedades.verificarDestino(propiedades.modulo.id) !== true) {
    evento.preventDefault()
  }
}
</script>

<template>
  <RouterLink class="acceso-rapido" :to="{ name: modulo.id }" @click="verificarAcceso">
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
.acceso-rapido:focus-visible { outline: 2px solid var(--erp-color-accion); outline-offset: 2px; }
small { display: block; color: var(--erp-color-texto-secundario); }
@media (pointer: coarse) { .acceso-rapido { min-height: max(44px, var(--erp-altura-elemento-menu)); } }
</style>
