<script setup>
import { computed, useId, useSlots } from 'vue'
import IconoBase from '@/compartido/componentes/iconografia/IconoBase.vue'

defineOptions({ inheritAttrs: false })

const propiedades = defineProps({
  animacionEntrada: String,
  titulo: { type: String, default: '' },
  subtitulo: { type: String, default: '' },
  icono: { type: String, default: '' },
})

const espacios = useSlots()
const identificadorTitulo = `tarjeta-${useId()}`
const mostrarEncabezado = computed(() => Boolean(
  propiedades.titulo || propiedades.subtitulo || propiedades.icono || espacios.encabezado || espacios.acciones,
))
</script>

<template>
  <article
    v-bind="$attrs"
    class="tarjeta-base"
    :data-movimiento="animacionEntrada"
    :aria-labelledby="titulo && !espacios.encabezado ? identificadorTitulo : undefined"
    :aria-label="titulo && espacios.encabezado ? titulo : undefined"
  >
    <header v-if="mostrarEncabezado" class="tarjeta-base__encabezado">
      <slot name="encabezado">
        <div class="tarjeta-base__identidad">
          <IconoBase v-if="icono" :nombre="icono" :tamano="20" />
          <div class="tarjeta-base__textos">
            <h2 v-if="titulo" :id="identificadorTitulo">{{ titulo }}</h2>
            <p v-if="subtitulo">{{ subtitulo }}</p>
          </div>
        </div>
      </slot>
      <div v-if="espacios.acciones" class="tarjeta-base__acciones">
        <slot name="acciones" />
      </div>
    </header>
    <div class="tarjeta-base__contenido">
      <slot />
    </div>
    <footer v-if="espacios.pie" class="tarjeta-base__pie">
      <slot name="pie" />
    </footer>
  </article>
</template>

<style scoped>
.tarjeta-base { display: grid; min-width: 0; gap: var(--erp-separacion-elementos); padding: var(--erp-padding-contenedor); border: var(--erp-borde-grosor) solid var(--erp-color-borde); border-radius: var(--erp-radio-lg); color: var(--erp-color-texto); background: var(--erp-color-superficie); box-shadow: var(--erp-sombra-sm); }
.tarjeta-base__encabezado { display: flex; min-width: 0; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: var(--erp-separacion-elementos); }
.tarjeta-base__identidad { display: flex; min-width: 0; align-items: flex-start; gap: var(--erp-espacio-3); }
.tarjeta-base__textos { min-width: 0; }
.tarjeta-base__textos h2 { margin: 0; font-size: var(--erp-texto-md); line-height: 1.35; overflow-wrap: anywhere; }
.tarjeta-base__textos p { margin: var(--erp-espacio-1) 0 0; color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-sm); overflow-wrap: anywhere; }
.tarjeta-base__acciones { display: flex; flex-wrap: wrap; align-items: center; gap: var(--erp-separacion-elementos); margin-inline-start: auto; }
.tarjeta-base__contenido { min-width: 0; }
.tarjeta-base__pie { display: flex; min-width: 0; flex-wrap: wrap; align-items: center; gap: var(--erp-separacion-elementos); padding-block-start: var(--erp-separacion-elementos); border-block-start: var(--erp-borde-grosor) solid var(--erp-color-borde); }
</style>
