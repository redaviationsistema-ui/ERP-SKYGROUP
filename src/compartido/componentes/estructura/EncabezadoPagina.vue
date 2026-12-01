<script setup>
import { useId } from 'vue'
import IconoBase from '@/compartido/componentes/iconografia/IconoBase.vue'

defineProps({
  aeronautico: Boolean,
  titulo: { type: String, required: true },
  descripcion: { type: String, default: '' },
  icono: { type: String, default: '' },
})

const identificadorTitulo = `encabezado-pagina-${useId()}`
</script>

<template>
  <header class="encabezado-pagina" :class="{ 'encabezado-pagina--aeronautico': aeronautico }" :aria-labelledby="identificadorTitulo">
    <svg v-if="aeronautico" class="encabezado-pagina__decoracion" viewBox="0 0 520 124" aria-hidden="true">
      <g fill="none" stroke="currentColor">
        <path d="M10 125C196 114 308 30 520 14M130 125C297 97 366 55 520 40M246 125C343 110 425 76 520 68" />
        <path d="m332 79 37-15-16-35 12-5 36 27 48-18c14-5 23 1 13 7l-51 25-3 29-13 5-14-23-37 14z" />
      </g>
    </svg>
    <div v-if="$slots.navegacion" class="encabezado-pagina__navegacion">
      <slot name="navegacion" />
    </div>
    <div class="encabezado-pagina__principal">
      <div class="encabezado-pagina__identidad">
        <IconoBase v-if="icono" :nombre="icono" :tamano="24" />
        <div class="encabezado-pagina__textos">
          <h1 :id="identificadorTitulo">{{ titulo }}</h1>
          <p v-if="descripcion">{{ descripcion }}</p>
        </div>
      </div>
      <div v-if="$slots.acciones" class="encabezado-pagina__acciones">
        <slot name="acciones" />
      </div>
    </div>
    <div v-if="$slots['contenido-adicional']" class="encabezado-pagina__adicional">
      <slot name="contenido-adicional" />
    </div>
  </header>
</template>

<style scoped>
.encabezado-pagina { display: grid; min-width: 0; gap: var(--erp-separacion-elementos); }
.encabezado-pagina__navegacion, .encabezado-pagina__adicional { min-width: 0; }
.encabezado-pagina__principal { display: flex; min-width: 0; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--erp-separacion-elementos); }
.encabezado-pagina__identidad { display: flex; min-width: 0; align-items: flex-start; gap: var(--erp-espacio-3); }
.encabezado-pagina__textos { min-width: 0; }
.encabezado-pagina h1 { margin: 0; font-size: var(--erp-texto-xl); line-height: 1.3; overflow-wrap: anywhere; }
.encabezado-pagina p { margin: var(--erp-espacio-1) 0 0; color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-sm); overflow-wrap: anywhere; }
.encabezado-pagina__acciones { display: flex; max-width: 100%; flex: 0 1 auto; flex-wrap: wrap; align-items: center; gap: var(--erp-separacion-elementos); margin-inline-start: auto; }
.encabezado-pagina__adicional:empty { display: none; }
@media (max-width: 560px) { .encabezado-pagina__acciones { width: 100%; margin-inline-start: 0; } }
</style>
