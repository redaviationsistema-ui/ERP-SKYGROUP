<script setup>
import { RouterLink } from 'vue-router'
import IconoBase from '@/compartido/componentes/iconografia/IconoBase.vue'
import { navegarEnMenu } from './navegarEnMenu'

defineProps({
  modulo: { type: Object, required: true },
  compacta: Boolean,
})

const emitir = defineEmits(['navegar'])
</script>

<template>
  <RouterLink v-slot="{ href, navigate, isActive, isExactActive }" :to="{ name: modulo.id }" custom>
    <a
      :href="href"
      :title="compacta ? modulo.titulo : undefined"
      :aria-current="isExactActive ? 'page' : isActive ? 'location' : undefined"
      :class="['elemento-menu', { 'elemento-menu--activo': isActive, 'elemento-menu--compacto': compacta }]"
      :data-modulo-id="modulo.id"
      @click="navegarEnMenu($event, navigate, () => emitir('navegar'))"
    >
      <IconoBase :nombre="modulo.icono" :tamano="18" class="elemento-menu__icono" />
      <span class="elemento-menu__texto" :class="{ 'sr-only': compacta }">
        <span class="elemento-menu__titulo">{{ modulo.titulo }}</span>
        <span class="elemento-menu__estado">{{ modulo.tituloEstado }}</span>
      </span>
    </a>
  </RouterLink>
</template>

<style scoped>
.elemento-menu {
  display: flex;
  align-items: center;
  min-width: 0;
  min-height: var(--erp-altura-elemento-menu);
  gap: var(--erp-separacion-elementos);
  padding: var(--erp-espacio-1) var(--erp-espacio-2);
  border: var(--erp-borde-grosor) solid transparent;
  border-radius: var(--erp-radio-md);
  color: var(--erp-color-texto);
  text-decoration: none;
}
.elemento-menu:hover { background: var(--erp-color-superficie-secundaria); }
.elemento-menu:focus-visible { outline: 2px solid var(--erp-color-borde-activo); outline-offset: -2px; }
.elemento-menu--activo {
  border-color: var(--erp-color-borde);
  background: var(--erp-color-superficie-secundaria);
  box-shadow: inset 3px 0 var(--erp-color-borde-activo);
  color: var(--erp-color-primario);
}
.elemento-menu--compacto { justify-content: center; gap: 0; }
.elemento-menu__icono { flex: none; }
.elemento-menu__texto { display: grid; min-width: 0; overflow-wrap: anywhere; }
.elemento-menu__titulo { font-weight: 600; font-size: var(--erp-texto-sm); }
.elemento-menu__estado { color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-xs); }
@media (pointer: coarse) { .elemento-menu { min-height: max(44px, var(--erp-altura-elemento-menu)); } }
</style>
