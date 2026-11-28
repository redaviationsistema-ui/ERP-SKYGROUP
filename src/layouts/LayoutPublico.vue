<script setup>
import { RouterView } from 'vue-router'
import { useI18n } from 'vue-i18n'
import SelectorIdioma from '@/compartido/componentes/navegacion/SelectorIdioma.vue'
import ContenedorPrincipal from './componentes/ContenedorPrincipal.vue'
import PiePagina from './componentes/PiePagina.vue'

const { t } = useI18n()
</script>

<template>
  <div class="layout-publico">
    <header class="layout-publico__encabezado">
      <SelectorIdioma :mostrar-etiqueta="false" />
    </header>
    <ContenedorPrincipal class="layout-publico__contenido">
      <RouterView />
    </ContenedorPrincipal>
    <PiePagina :informacion="t('sistema.descripcion')" />
  </div>
</template>

<style scoped>
.layout-publico {
  display: grid;
  grid-template-rows: auto 1fr auto;
  min-height: 100vh;
  min-height: 100dvh;
}
.layout-publico__encabezado { display: flex; justify-content: flex-end; padding: var(--erp-padding-contenedor); }
.layout-publico__contenido { display: grid; place-items: center; }
</style>
