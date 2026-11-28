<script setup>
import { useI18n } from 'vue-i18n'
import BotonIcono from '@/compartido/componentes/botones/BotonIcono.vue'

defineProps({ compacta: Boolean })
const emitir = defineEmits(['alternar'])
const { t } = useI18n()
</script>

<template>
  <div class="pie-menu" :class="{ 'pie-menu--compacto': compacta }">
    <slot />
    <BotonIcono
      :icono="compacta ? 'siguiente' : 'regresar'"
      :etiqueta="t(compacta ? 'navegacion.expandirMenu' : 'navegacion.colapsarMenu')"
      aria-controls="navegacion-escritorio"
      @click="emitir('alternar')"
    />
  </div>
</template>

<style scoped>
.pie-menu {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--erp-separacion-elementos);
  padding: var(--erp-espacio-2);
  border-block-start: var(--erp-borde-grosor) solid var(--erp-color-borde);
}
.pie-menu--compacto { justify-content: center; }
</style>
