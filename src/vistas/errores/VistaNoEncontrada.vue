<script setup>
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import ContenedorPagina from '@/layouts/componentes/ContenedorPagina.vue'

const { t } = useI18n({ useScope: 'global' })
</script>

<template>
  <ContenedorPagina class="panel-error" ancho-maximo="480px">
    <span class="codigo-error">404</span>
    <h1>{{ t('errores.paginaNoEncontrada.titulo') }}</h1>
    <p>{{ t('errores.paginaNoEncontrada.descripcion') }}</p>
    <RouterLink :to="{ name: 'inicio' }" class="enlace-inicio">{{ t('navegacion.regresarInicio') }}</RouterLink>
  </ContenedorPagina>
</template>

<style scoped>
.panel-error { justify-items: center; padding: var(--erp-padding-contenedor); text-align: center; background: var(--erp-color-superficie); border: var(--erp-borde-grosor) solid var(--erp-color-borde); border-radius: var(--erp-radio-lg); }
.panel-error h1, .panel-error p { margin: 0; }
.enlace-inicio:focus-visible { outline: 2px solid var(--erp-color-borde-activo); outline-offset: 2px; }
.codigo-error { font-size: 64px; font-weight: 700; color: var(--erp-color-primario); }
.enlace-inicio { display: inline-flex; padding: var(--erp-espacio-3) var(--erp-espacio-5); color: var(--erp-color-texto-sobre-primario); background: var(--erp-color-primario); border-radius: var(--erp-radio-lg); text-decoration: none; }
</style>
