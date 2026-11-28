<script setup>
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import SelectorIdioma from '@/compartido/componentes/navegacion/SelectorIdioma.vue'

const { t } = useI18n({ useScope: 'global' })
</script>

<template>
  <main class="contenedor-error">
    <section class="panel-error">
      <span class="codigo-error">404</span>
      <SelectorIdioma />
      <h1>{{ t('errores.paginaNoEncontrada.titulo') }}</h1>
      <p>{{ t('errores.paginaNoEncontrada.descripcion') }}</p>
      <RouterLink :to="{ name: 'inicio' }" class="enlace-inicio">{{ t('navegacion.regresarInicio') }}</RouterLink>
    </section>
  </main>
</template>

<style scoped>
.contenedor-error { min-height: 100vh; display: grid; place-items: center; padding: 24px; }
.panel-error { width: 100%; max-width: 480px; padding: var(--erp-espacio-8); text-align: center; background: var(--erp-color-superficie); border: var(--erp-borde-grosor) solid var(--erp-color-borde); border-radius: var(--erp-radio-lg); }
.codigo-error { font-size: 64px; font-weight: 700; color: var(--erp-color-primario); }
.enlace-inicio { display: inline-flex; margin-top: var(--erp-espacio-5); padding: var(--erp-espacio-3) var(--erp-espacio-5); color: var(--erp-color-texto-sobre-primario); background: var(--erp-color-primario); border-radius: var(--erp-radio-lg); text-decoration: none; }
</style>
