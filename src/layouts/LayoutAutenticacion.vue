<script setup>
import { computed } from 'vue'
import { Globe } from '@lucide/vue'
import { RouterView, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import SelectorIdioma from '@/compartido/componentes/navegacion/SelectorIdioma.vue'
import SelectorTema from '@/compartido/componentes/preferencias/SelectorTema.vue'
import ContenedorPrincipal from './componentes/ContenedorPrincipal.vue'

import FondoAeronautico from '@/modulos/autenticacion/componentes/FondoAeronautico.vue'
import MarcaAcceso from '@/modulos/autenticacion/componentes/MarcaAcceso.vue'
import '@/recursos/estilos/autenticacion.css'

const { t } = useI18n()
const ruta = useRoute()
const esAcceso = computed(() => ruta.name === 'autenticacion-iniciar-sesion')
</script>

<template>
  <div class="layout-autenticacion" :class="{ 'layout-autenticacion--acceso': esAcceso }">
    <FondoAeronautico v-if="esAcceso" />
    <header class="layout-autenticacion__encabezado">
      <div v-if="esAcceso" class="layout-autenticacion__marca">
        <span>{{ t('autenticacion.erp') }}</span>
        <MarcaAcceso />
      </div>
      <strong v-else>{{ t('sistema.nombre') }}</strong>
      <div class="layout-autenticacion__preferencias">
        <div class="layout-autenticacion__idioma">
          <Globe v-if="esAcceso" :size="16" aria-hidden="true" />
          <SelectorIdioma :mostrar-etiqueta="false" />
        </div>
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

.layout-autenticacion--acceso .layout-autenticacion__encabezado {
  min-block-size: 5rem;
  padding: .75rem var(--acceso-margen);
  background: color-mix(in srgb, var(--acceso-marino) 94%, transparent);
  border-color: var(--acceso-dorado);
  color: var(--acceso-blanco);
  color-scheme: dark;
}
.layout-autenticacion--acceso .layout-autenticacion__contenido {
  padding: clamp(1.25rem, 3.8vw, 3.75rem) var(--acceso-margen);
}
.layout-autenticacion__marca { display: flex; align-items: center; gap: .95rem; }
.layout-autenticacion__marca span {
  padding-inline-end: .95rem;
  border-inline-end: 1px solid var(--acceso-dorado);
  font-size: clamp(1rem, 1.6vw, 1.5rem);
  font-weight: 700;
  letter-spacing: .1em;
}
.layout-autenticacion--acceso .layout-autenticacion__preferencias { font-size: .875rem; }
.layout-autenticacion__idioma { position: relative; display: flex; align-items: center; }
.layout-autenticacion__idioma > svg {
  position: absolute;
  inset-inline-start: .65rem;
  color: var(--acceso-azul-claro);
  pointer-events: none;
}
.layout-autenticacion--acceso .layout-autenticacion__idioma :deep(select) {
  padding-inline-start: 2rem;
  min-height: 44px;
  border-color: var(--acceso-dorado);
  background: var(--acceso-azul);
  transition: background-color var(--acceso-transicion);
}
.layout-autenticacion--acceso :deep(.selector-tema__control) {
  min-block-size: 44px;
  min-inline-size: 44px;
  color: var(--acceso-blanco);
}
.layout-autenticacion--acceso :deep(.selector-tema__control:hover) { background: var(--acceso-acero); }
.layout-autenticacion--acceso :deep(.selector-tema__control:has(select:focus-visible)),
.layout-autenticacion--acceso .layout-autenticacion__idioma :deep(select:focus-visible) { outline-color: var(--acceso-dorado-brillante); }
@media (min-width: 52.01rem) and (max-height: 56.25rem) {
  .layout-autenticacion--acceso .layout-autenticacion__contenido { padding-block: 1.5rem; }
}
@media (max-width: 38rem) {
  .layout-autenticacion--acceso .layout-autenticacion__encabezado { min-block-size: 4.25rem; gap: .4rem; }
  .layout-autenticacion--acceso .layout-autenticacion__preferencias { gap: .25rem; }
  .layout-autenticacion__marca { gap: .45rem; }
  .layout-autenticacion__marca span { padding-inline-end: .45rem; }
}
@media (max-width: 23rem) {
  .layout-autenticacion--acceso .layout-autenticacion__encabezado { gap: .25rem; }
  .layout-autenticacion--acceso .layout-autenticacion__preferencias { font-size: .8125rem; }
  .layout-autenticacion--acceso .layout-autenticacion__idioma :deep(select) { padding-inline-start: 1.65rem; }
  .layout-autenticacion__idioma > svg { inset-inline-start: .45rem; inline-size: .85rem; }
}
</style>
