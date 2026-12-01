<script setup>
import { useI18n } from 'vue-i18n'
import Toast from 'primevue/toast'
import IconoBase from '../iconografia/IconoBase.vue'
import { GRUPO_NOTIFICACIONES } from '../../contratos/notificaciones.contratos'

const { t } = useI18n()
const permitirPausa = () => {}
const iconos = { success: 'estados.correcto', error: 'estados.error', warn: 'estados.advertencia', info: 'estados.informacion' }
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
    :on-mouse-enter="permitirPausa"
    :on-mouse-leave="permitirPausa"
  >
    <template #message="{ message }">
      <IconoBase :nombre="iconos[message.severity] || iconos.info" :tamano="20"
        :class="{ 'notificaciones-base__confirmacion': message.severity === 'success' }" />
      <div>
        <strong>{{ message.summary || t('notificaciones.informacion') }}</strong>
        <div v-if="message.detail">{{ message.detail }}</div>
        <span v-if="message.life" class="notificaciones-base__tiempo" aria-hidden="true"
          :style="{ '--erp-vida-aviso': `${message.life}ms` }" />
      </div>
    </template>
    <template #closeicon><IconoBase nombre="cerrar" :tamano="16" /></template>
  </Toast>
</template>

<style>
.notificaciones-base { width: min(26rem, calc(100vw - 2 * var(--erp-espacio-3))); }
.notificaciones-base__mensaje { overflow-wrap: anywhere; }
.notificaciones-base__contenido { gap: var(--erp-separacion-elementos); padding: var(--erp-padding-contenedor); }
.notificaciones-base__cierre { min-width: var(--erp-altura-boton); min-height: var(--erp-altura-boton); }
@media (max-width: 560px) {
  .notificaciones-base[data-p~="top-right"] {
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
