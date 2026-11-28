<script setup>
import Toast from 'primevue/toast'
import IconoBase from '../iconografia/IconoBase.vue'
import { GRUPO_NOTIFICACIONES, VARIANTES_NOTIFICACIONES } from '../../contratos/notificaciones.contratos'

const iconos = Object.fromEntries(Object.values(VARIANTES_NOTIFICACIONES).map(({ severidad, icono }) => [severidad, icono]))
</script>

<template>
  <Toast
    :group="GRUPO_NOTIFICACIONES"
    :pt="{
      root: { class: 'notificaciones-base' },
      message: { class: 'notificaciones-base__mensaje' },
      messageContent: { class: 'notificaciones-base__contenido' },
      closeButton: { class: 'notificaciones-base__cierre', type: 'button' },
    }"
    position="top-right"
    mode="expanded"
  >
    <template #messageicon="{ message }"><IconoBase :nombre="iconos[message.severity] || 'informacion'" :tamano="18" /></template>
    <template #closeicon><IconoBase nombre="cerrar" :tamano="16" /></template>
  </Toast>
</template>

<style>
.notificaciones-base { width: min(26rem, calc(100vw - 2 * var(--erp-espacio-3))); }
.notificaciones-base__mensaje { overflow-wrap: anywhere; }
.notificaciones-base__contenido { gap: var(--erp-separacion-elementos); padding: var(--erp-padding-contenedor); }
.notificaciones-base__cierre { min-width: var(--erp-altura-boton); min-height: var(--erp-altura-boton); }
@media (max-width: 560px) {
  .notificaciones-base[data-position="top-right"] {
    top: calc(env(safe-area-inset-top) + var(--erp-espacio-3)) !important;
    right: var(--erp-espacio-3) !important;
  }
}
@media (pointer: coarse) {
  .notificaciones-base__cierre { min-width: 44px; min-height: 44px; }
}
@media (prefers-reduced-motion: reduce) {
  .notificaciones-base__mensaje { animation-duration: 1ms; transition-duration: 1ms; }
}
</style>
