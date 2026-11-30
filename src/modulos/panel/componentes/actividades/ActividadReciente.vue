<script setup>
import { useI18n } from 'vue-i18n'
import ElementoActividad from './ElementoActividad.vue'

defineProps({ dato: { type: Object, required: true } })
const { t } = useI18n({ useScope: 'global' })
</script>

<template>
  <div class="actividad-reciente" data-testid="lista-actividades">
    <p v-if="dato.parcial" class="actividad-reciente__parcial" role="status">{{ t('panel.operaciones.respuestaParcial') }}</p>
    <ol class="actividad-reciente__lista" :aria-label="t('panel.operaciones.actividad.titulo')">
      <ElementoActividad v-for="actividad in dato.elementos" :key="String(actividad.identificador)" :actividad="actividad" />
    </ol>
  </div>
</template>

<style scoped>
.actividad-reciente { min-width: 0; }
.actividad-reciente__lista { display: grid; margin: 0; padding: 0; list-style: none; }
.actividad-reciente__parcial { margin: 0 0 var(--erp-espacio-2); color: var(--erp-color-advertencia); font-size: var(--erp-texto-xs); }
</style>
