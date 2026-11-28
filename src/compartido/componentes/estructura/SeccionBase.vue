<script setup>
import { computed, useId, useSlots } from 'vue'
import IconoBase from '@/compartido/componentes/iconografia/IconoBase.vue'

defineOptions({ inheritAttrs: false })

const propiedades = defineProps({
  titulo: { type: String, default: '' },
  descripcion: { type: String, default: '' },
  icono: { type: String, default: '' },
})

const espacios = useSlots()
const identificadorTitulo = `seccion-${useId()}`
const mostrarEncabezado = computed(() => Boolean(
  propiedades.titulo || propiedades.descripcion || propiedades.icono || espacios.acciones,
))
</script>

<template>
  <section
    v-bind="$attrs"
    class="seccion-base"
    :aria-labelledby="titulo ? identificadorTitulo : undefined"
  >
    <header v-if="mostrarEncabezado" class="seccion-base__encabezado">
      <div class="seccion-base__identidad">
        <IconoBase v-if="icono" :nombre="icono" :tamano="18" />
        <div class="seccion-base__textos">
          <h2 v-if="titulo" :id="identificadorTitulo">{{ titulo }}</h2>
          <p v-if="descripcion">{{ descripcion }}</p>
        </div>
      </div>
      <div v-if="espacios.acciones" class="seccion-base__acciones">
        <slot name="acciones" />
      </div>
    </header>
    <div class="seccion-base__contenido"><slot /></div>
    <footer v-if="espacios.pie" class="seccion-base__pie"><slot name="pie" /></footer>
  </section>
</template>

<style scoped>
.seccion-base { display: grid; min-width: 0; gap: var(--erp-separacion-elementos); }
.seccion-base__encabezado { display: flex; min-width: 0; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--erp-separacion-elementos); }
.seccion-base__identidad { display: flex; min-width: 0; align-items: flex-start; gap: var(--erp-espacio-2); }
.seccion-base__textos { min-width: 0; }
.seccion-base h2 { margin: 0; font-size: var(--erp-texto-md); line-height: 1.35; overflow-wrap: anywhere; }
.seccion-base p { margin: var(--erp-espacio-1) 0 0; color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-sm); overflow-wrap: anywhere; }
.seccion-base__acciones, .seccion-base__pie { display: flex; min-width: 0; flex-wrap: wrap; align-items: center; gap: var(--erp-separacion-elementos); }
.seccion-base__acciones { margin-inline-start: auto; }
.seccion-base__contenido { min-width: 0; }
.seccion-base__pie { padding-block-start: var(--erp-separacion-elementos); border-block-start: var(--erp-borde-grosor) solid var(--erp-color-borde); }
</style>
