<script setup>
import { ref, useId, watch } from 'vue'
import IconoBase from '@/compartido/componentes/iconografia/IconoBase.vue'
import ElementoMenu from './ElementoMenu.vue'

const propiedades = defineProps({
  grupo: { type: Object, required: true },
  compacta: Boolean,
  activo: Boolean,
})

const emitir = defineEmits(['navegar'])
const abierto = ref(true)
const identificador = useId()

watch(() => propiedades.activo, (activo) => { if (activo) abierto.value = true })
</script>

<template>
  <section
    v-if="grupo.modulos.length"
    :data-grupo-menu="grupo.id"
    :class="['grupo-menu', { 'grupo-menu--activo': activo, 'grupo-menu--compacto': compacta }]"
  >
    <h3 class="grupo-menu__titulo" :class="{ 'sr-only': compacta }">
      <template v-if="compacta">{{ grupo.titulo }}</template>
      <button
        v-else
        type="button"
        :aria-expanded="abierto"
        :aria-controls="identificador"
        class="grupo-menu__control"
        @click="abierto = !abierto"
      >
        {{ grupo.titulo }}
        <IconoBase nombre="siguiente" :tamano="14" class="grupo-menu__indicador" />
      </button>
    </h3>
    <div class="erp-acordeon" :aria-hidden="!abierto && !compacta" :inert.attr="!abierto && !compacta ? '' : null">
    <ul :id="identificador" :aria-label="grupo.titulo" class="grupo-menu__lista">
      <li v-for="modulo in grupo.modulos" :key="modulo.id">
        <ElementoMenu :modulo="modulo" :compacta="compacta" @navegar="emitir('navegar')" />
      </li>
    </ul>
    </div>
  </section>
</template>

<style scoped>
.grupo-menu { min-width: 0; }
.grupo-menu__titulo { margin: 0; }
.grupo-menu__control {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  min-height: var(--erp-altura-boton);
  gap: var(--erp-espacio-2);
  padding: var(--erp-espacio-1) var(--erp-espacio-2);
  border: 0;
  border-radius: var(--erp-radio-md);
  background: transparent;
  color: var(--erp-color-texto-secundario);
  font: inherit;
  font-size: var(--erp-texto-xs);
  font-weight: 600;
  text-align: start;
  cursor: pointer;
}
.grupo-menu__control:hover { background: var(--erp-color-superficie-secundaria); }
.grupo-menu__control:focus-visible { outline: 2px solid var(--erp-color-borde-activo); outline-offset: -2px; }
.grupo-menu--activo .grupo-menu__control { color: var(--erp-color-primario); }
.grupo-menu--activo .grupo-menu__control[aria-expanded="false"] { box-shadow: inset 3px 0 var(--erp-color-borde-activo); }
.grupo-menu__indicador { flex: none; }
.grupo-menu__control[aria-expanded="true"] .grupo-menu__indicador { transform: rotate(90deg); }
.grupo-menu__lista { display: grid; gap: var(--erp-espacio-1); margin: 0; padding: 0; list-style: none; }
.grupo-menu--compacto + .grupo-menu--compacto {
  border-block-start: var(--erp-borde-grosor) solid var(--erp-color-borde);
  padding-block-start: var(--erp-separacion-elementos);
}
@media (pointer: coarse) { .grupo-menu__control { min-height: max(44px, var(--erp-altura-boton)); } }
</style>
