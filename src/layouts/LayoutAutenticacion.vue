<script setup>
import { RouterView } from 'vue-router'
import { useI18n } from 'vue-i18n'
import SelectorIdioma from '@/compartido/componentes/navegacion/SelectorIdioma.vue'
import SelectorTema from '@/compartido/componentes/preferencias/SelectorTema.vue'
import ContenedorPrincipal from './componentes/ContenedorPrincipal.vue'

const { t } = useI18n()
</script>

<template>
  <div class="layout-autenticacion">
    <header class="layout-autenticacion__encabezado">
      <strong>{{ t('sistema.nombre') }}</strong>
      <div class="layout-autenticacion__preferencias">
        <SelectorIdioma :mostrar-etiqueta="false" />
        <SelectorTema compacto />
      </div>
    </header>
    <ContenedorPrincipal class="layout-autenticacion__contenido">
      <RouterView />
    </ContenedorPrincipal>
  </div>
</template>

<style scoped>
.layout-autenticacion {
  display: grid;
  grid-template-rows: auto 1fr;
  min-height: 100vh;
  min-height: 100dvh;
}
.layout-autenticacion__encabezado {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: var(--erp-separacion-elementos);
  padding: var(--erp-padding-contenedor);
  border-block-end: var(--erp-borde-grosor) solid var(--erp-color-borde);
  background: var(--erp-color-superficie);
}
.layout-autenticacion__preferencias { display: inline-flex; align-items: center; gap: var(--erp-espacio-2); }
.layout-autenticacion__contenido { display: grid; place-items: center; }
.layout-autenticacion__contenido { padding: clamp(var(--erp-espacio-3), 4vw, var(--erp-espacio-8)); }
</style>
