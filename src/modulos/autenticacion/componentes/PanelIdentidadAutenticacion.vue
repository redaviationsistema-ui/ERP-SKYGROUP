<script setup>
import { useI18n } from 'vue-i18n'
import IconoBase from '@/compartido/componentes/iconografia/IconoBase.vue'

const { t } = useI18n({ useScope: 'global' })
const caracteristicas = ['beneficioModular', 'beneficioContexto', 'beneficioPreferencias']
</script>

<template>
  <aside class="panel-identidad" :aria-label="t('autenticacion.panelInstitucional')">
    <div class="panel-identidad__marca">
      <span class="panel-identidad__simbolo"><IconoBase nombre="autenticacion" :tamano="26" /></span>
      <span>{{ t('autenticacion.marca') }}</span>
    </div>
    <div class="panel-identidad__contenido">
      <p class="panel-identidad__sobrelinea">{{ t('sistema.descripcion') }}</p>
      <h2>{{ t('autenticacion.panelInstitucional') }}</h2>
      <p class="panel-identidad__descripcion">{{ t('autenticacion.descripcionInstitucional') }}</p>
      <ul>
        <li v-for="clave in caracteristicas" :key="clave">
          <IconoBase nombre="correcto" :tamano="18" />
          <span>{{ t(`autenticacion.${clave}`) }}</span>
        </li>
      </ul>
    </div>
    <p class="panel-identidad__pie">{{ t('sistema.nombre') }}</p>
  </aside>
</template>

<style scoped>
.panel-identidad { display: flex; min-width: 0; flex-direction: column; justify-content: space-between; gap: var(--erp-espacio-8); min-height: 32rem; padding: clamp(var(--erp-espacio-6), 5vw, var(--erp-espacio-10)); border-radius: var(--erp-radio-xl); color: var(--erp-color-texto-sobre-navegacion); background: var(--erp-color-navegacion); }
.panel-identidad__marca { display: flex; align-items: center; gap: var(--erp-espacio-3); font-size: var(--erp-texto-lg); font-weight: 700; }
.panel-identidad__simbolo { display: grid; place-items: center; inline-size: 3rem; block-size: 3rem; border: 1px solid color-mix(in srgb, currentColor 28%, transparent); border-radius: var(--erp-radio-lg); }
.panel-identidad__contenido { max-width: 34rem; }
.panel-identidad__sobrelinea { margin: 0 0 var(--erp-espacio-3); opacity: .78; font-size: var(--erp-texto-sm); }
h2 { margin: 0; font-size: clamp(var(--erp-texto-2xl), 4vw, 2.75rem); line-height: 1.12; }
.panel-identidad__descripcion { max-width: 38rem; margin: var(--erp-espacio-4) 0 0; opacity: .86; font-size: var(--erp-texto-base); line-height: 1.65; }
ul { display: grid; gap: var(--erp-espacio-3); margin: var(--erp-espacio-6) 0 0; padding: 0; list-style: none; }
li { display: flex; align-items: flex-start; gap: var(--erp-espacio-2); line-height: 1.5; }
li :deep(svg) { flex: 0 0 auto; margin-top: .15em; }
.panel-identidad__pie { margin: 0; opacity: .7; font-size: var(--erp-texto-xs); }
@media (max-width: 760px) { .panel-identidad { display: none; } }
</style>
