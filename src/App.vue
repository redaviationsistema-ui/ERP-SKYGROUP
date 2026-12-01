<script setup>
import { useMovimientoPagina } from '@/compartido/composables/useMovimientoPagina'
import { onUnmounted } from 'vue'
import NotificacionesBase from '@/compartido/componentes/notificaciones/NotificacionesBase.vue'
import { RouterView } from 'vue-router'
import { usePrimeVue } from 'primevue/config'
import { registrarActualizadorLocalePrimeVue } from '@/aplicacion/complementos/primevue'

const { config } = usePrimeVue()
const detenerActualizadorLocale = registrarActualizadorLocalePrimeVue((locale) => {
  config.locale = locale
})

useMovimientoPagina()
onUnmounted(detenerActualizadorLocale)
</script>

<template>
  <RouterView />
  <NotificacionesBase />
</template>
