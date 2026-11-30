<script setup>
import { useI18n } from 'vue-i18n'
import ElementoTarea from './ElementoTarea.vue'

defineProps({ dato: { type: Object, required: true } })
const { t } = useI18n({ useScope: 'global' })
</script>

<template>
  <div class="tareas-pendientes" data-testid="lista-tareas">
    <p v-if="dato.parcial" class="tareas-pendientes__parcial" role="status">{{ t('panel.operaciones.respuestaParcial') }}</p>
    <ul class="tareas-pendientes__lista" :aria-label="t('panel.operaciones.tareas.titulo')">
      <ElementoTarea v-for="tarea in dato.elementos" :key="String(tarea.identificador)" :tarea="tarea" />
    </ul>
  </div>
</template>

<style scoped>
.tareas-pendientes { min-width: 0; }
.tareas-pendientes__lista { display: grid; margin: 0; padding: 0; list-style: none; }
.tareas-pendientes__parcial { margin: 0 0 var(--erp-espacio-2); color: var(--erp-color-advertencia); font-size: var(--erp-texto-xs); }
</style>
