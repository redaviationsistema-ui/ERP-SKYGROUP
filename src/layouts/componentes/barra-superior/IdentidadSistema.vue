<script setup>
import MarcaAcceso from '@/modulos/autenticacion/componentes/MarcaAcceso.vue'
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
</script>

<template>
  <div class="identidad-sistema">
    <RouterLink class="identidad-sistema__enlace" :to="{ name: 'inicio' }"><MarcaAcceso /></RouterLink>
    <div class="identidad-sistema__producto">
      <strong>ERP</strong>
      <span class="identidad-sistema__espacio"><slot>{{ t('sistema.descripcion') }}</slot></span>
    </div>
  </div>
</template>

<style scoped>
.identidad-sistema { min-width: 0; display: flex; align-items: center; gap: .85rem; }
.identidad-sistema__enlace { color: inherit; text-decoration: none; }
.identidad-sistema__enlace:focus-visible { outline: 2px solid var(--erp-corporativo-dorado-claro); outline-offset: 3px; }
.identidad-sistema__producto { display: grid; padding-inline-start: .85rem; border-inline-start: 1px solid var(--erp-corporativo-dorado); line-height: 1.2; }
.identidad-sistema__espacio { color: var(--erp-corporativo-plata); font-size: var(--erp-texto-xs); }
@media (max-width: 67rem) {
  .identidad-sistema__espacio { display: none; }
}
@media (max-width: 32rem) {
  .identidad-sistema { gap: .4rem; }
  .identidad-sistema__producto { padding-inline-start: .4rem; }
}
</style>
