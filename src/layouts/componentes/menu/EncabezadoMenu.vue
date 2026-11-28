<script setup>
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import IconoBase from '@/compartido/componentes/iconografia/IconoBase.vue'
import { navegarEnMenu } from './navegarEnMenu'

defineProps({ compacta: Boolean })

const emitir = defineEmits(['navegar'])
const { t } = useI18n()
const nombre = 'ERP'
</script>

<template>
  <RouterLink v-slot="{ href, navigate, isExactActive }" :to="{ name: 'inicio' }" custom>
    <a
      :href="href"
      :title="t('navegacion.inicio')"
      :aria-label="nombre + ' · ' + t('navegacion.inicio')"
      :aria-current="isExactActive ? 'page' : undefined"
      :class="['encabezado-menu', { 'encabezado-menu--compacto': compacta }]"
      @click="navegarEnMenu($event, navigate, () => emitir('navegar'))"
    >
      <span class="encabezado-menu__marca"><IconoBase nombre="panel" :tamano="18" /></span>
      <span v-if="!compacta">{{ nombre }}</span>
    </a>
  </RouterLink>
</template>

<style scoped>
.encabezado-menu {
  display: flex;
  align-items: center;
  gap: var(--erp-separacion-elementos);
  min-height: var(--erp-altura-boton);
  min-width: 0;
  border-radius: var(--erp-radio-md);
  color: var(--erp-color-texto);
  font-size: var(--erp-texto-sm);
  font-weight: 700;
  text-decoration: none;
  overflow-wrap: anywhere;
}
.encabezado-menu--compacto { justify-content: center; }
.encabezado-menu:focus-visible { outline: 2px solid var(--erp-color-borde-activo); outline-offset: 2px; }
.encabezado-menu__marca {
  display: grid;
  width: 32px;
  height: 32px;
  flex: none;
  place-items: center;
  background: var(--erp-color-primario);
  color: var(--erp-color-texto-sobre-primario);
  border-radius: var(--erp-radio-md);
}
@media (pointer: coarse) { .encabezado-menu { min-height: max(44px, var(--erp-altura-boton)); } }
</style>
