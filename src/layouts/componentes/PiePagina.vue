<script setup>
import { useI18n } from 'vue-i18n'

defineProps({ informacion: String })
const { t } = useI18n()
</script>

<template>
  <footer class="pie-pagina">
    <strong>{{ t('sistema.nombre') }}</strong>
    <span v-if="informacion">{{ informacion }}</span>
    <slot />
  </footer>
</template>

<style scoped>
.pie-pagina {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--erp-espacio-1) var(--erp-separacion-elementos);
  min-width: 0;
  padding: var(--erp-espacio-2) var(--erp-padding-contenedor);
  border-block-start: var(--erp-borde-grosor) solid var(--erp-color-borde);
  background: var(--erp-color-superficie);
  color: var(--erp-color-texto-secundario);
  font-size: var(--erp-texto-xs);
  overflow-wrap: anywhere;
}
</style>
