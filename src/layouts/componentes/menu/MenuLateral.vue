<script setup>
import { useI18n } from 'vue-i18n'
import NavegacionModulos from '@/compartido/componentes/navegacion/NavegacionModulos.vue'
import EncabezadoMenu from './EncabezadoMenu.vue'
import PieMenu from './PieMenu.vue'

defineProps({
  compacta: Boolean,
  controlEnPie: { type: Boolean, default: true },
})
const emitir = defineEmits(['alternar'])
const { t } = useI18n()
</script>

<template>
  <aside id="navegacion-lateral" class="menu-lateral" data-testid="registro-modulos">
    <div class="menu-lateral__encabezado">
      <EncabezadoMenu :compacta="compacta" />
    </div>
    <div id="navegacion-escritorio" class="menu-lateral__desplazamiento">
      <h2 class="menu-lateral__titulo" :class="{ 'sr-only': compacta }">{{ t('navegacion.modulosEmpresariales') }}</h2>
      <NavegacionModulos :compacta="compacta" />
    </div>
    <PieMenu v-if="controlEnPie" :compacta="compacta" @alternar="emitir('alternar')">
      <slot name="pie" />
    </PieMenu>
    <slot v-else name="pie" />
  </aside>
</template>

<style scoped>
.menu-lateral {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  min-width: 0;
  min-height: 0;
  border-inline-end: var(--erp-borde-grosor) solid var(--erp-color-borde);
  background: var(--erp-color-superficie);
}
.menu-lateral__encabezado {
  padding: var(--erp-espacio-2);
  border-block-end: var(--erp-borde-grosor) solid var(--erp-color-borde);
}
.menu-lateral__desplazamiento { min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: var(--erp-espacio-2); }
.menu-lateral__titulo { margin: var(--erp-espacio-1) var(--erp-espacio-2) var(--erp-separacion-elementos); font-size: var(--erp-texto-sm); }
</style>
