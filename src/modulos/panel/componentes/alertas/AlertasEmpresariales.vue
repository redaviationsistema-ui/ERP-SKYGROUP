<script setup>
import { useI18n } from 'vue-i18n'
import ElementoAlerta from './ElementoAlerta.vue'

defineProps({ dato: { type: Object, required: true } })
const { t } = useI18n({ useScope: 'global' })
</script>

<template>
  <div class="alertas-empresariales" data-testid="lista-alertas">
    <p v-if="dato.parcial" class="alertas-empresariales__parcial" role="status">{{ t('panel.operaciones.respuestaParcial') }}</p>
    <ul class="alertas-empresariales__lista" :aria-label="t('panel.operaciones.alertas.titulo')">
      <ElementoAlerta v-for="alerta in dato.elementos" :key="String(alerta.identificador)" :alerta="alerta" />
    </ul>
  </div>
</template>

<style scoped>
.alertas-empresariales { min-width: 0; }
.alertas-empresariales__lista { display: grid; gap: var(--erp-espacio-2); margin: 0; padding: 0; list-style: none; }
.alertas-empresariales__parcial { margin: 0 0 var(--erp-espacio-2); color: var(--erp-color-advertencia); font-size: var(--erp-texto-xs); }
</style>
