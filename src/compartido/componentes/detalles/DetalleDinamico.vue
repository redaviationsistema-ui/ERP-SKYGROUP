<script setup>
import { computed } from 'vue'
import SeccionDetalle from './SeccionDetalle.vue'
import { prepararConfiguracionDetalle } from '@/compartido/contratos/detalles.contratos'

const propiedades = defineProps({
  configuracion: { type: [Object, Array], required: true },
  registro: { type: Object, required: true },
  cargando: Boolean,
  tarjeta: { type: Boolean, default: true },
})

const preparada = computed(() => prepararConfiguracionDetalle(propiedades.configuracion))
const camposVisibles = computed(() => preparada.value.campos.filter((campo) => (
  typeof campo.visible !== 'function' || campo.visible(propiedades.registro)
)))

const secciones = computed(() => {
  const definidas = preparada.value.secciones.map((seccion) => ({
    ...seccion,
    campos: camposVisibles.value.filter((campo) => campo.seccion === seccion.id),
  })).filter((seccion) => seccion.campos.length)

  const generales = camposVisibles.value.filter((campo) => campo.seccion === 'general')
  if (generales.length && !definidas.some((seccion) => seccion.id === 'general')) {
    definidas.push({
      id: 'general',
      titulo: '',
      columnas: preparada.value.columnas,
      campos: generales,
      orden: Number.MAX_SAFE_INTEGER,
    })
  }
  return definidas.sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0))
})
</script>

<template>
  <div class="detalle-dinamico" :aria-busy="cargando">
    <SeccionDetalle
      v-for="seccion in secciones"
      :key="seccion.id"
      :seccion="seccion"
      :campos="seccion.campos"
      :registro="registro"
      :columnas="seccion.columnas ?? preparada.columnas"
      :tarjeta="tarjeta"
    >
      <template v-for="campo in seccion.campos" #[`campo-${campo.id}`]="alcance">
        <slot :name="`campo-${campo.id}`" v-bind="alcance || {}" />
      </template>
      <template v-if="$slots[`seccion-${seccion.id}`]" #default>
        <slot :name="`seccion-${seccion.id}`" :seccion="seccion" :registro="registro" />
      </template>
    </SeccionDetalle>
    <slot :registro="registro" :campos="camposVisibles" />
  </div>
</template>

<style scoped>
.detalle-dinamico { display: grid; min-width: 0; gap: var(--erp-separacion-elementos); }
</style>
