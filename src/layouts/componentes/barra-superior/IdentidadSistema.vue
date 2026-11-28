<script setup>
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
</script>

<template>
  <div class="identidad-sistema">
    <RouterLink class="identidad-sistema__enlace" :to="{ name: 'inicio' }">{{ t('sistema.nombre') }}</RouterLink>
    <span class="identidad-sistema__espacio">
      <slot>{{ t('sistema.descripcion') }}</slot>
    </span>
  </div>
</template>

<style scoped>
.identidad-sistema { min-width: 0; display: grid; gap: var(--erp-espacio-1); overflow-wrap: anywhere; }
.identidad-sistema__enlace { color: var(--erp-color-texto); font-weight: 700; font-size: var(--erp-texto-md); text-decoration: none; justify-self: start; }
.identidad-sistema__enlace:focus-visible { outline: 2px solid var(--erp-color-borde-activo); outline-offset: 2px; }
.identidad-sistema__espacio { color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-xs); }
@media (max-width: 767px) {
  .identidad-sistema__enlace { font-size: var(--erp-texto-sm); }
  .identidad-sistema__espacio { display: none; }
}
</style>
