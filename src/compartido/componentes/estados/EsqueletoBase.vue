<script setup>
import { computed } from 'vue'
import Skeleton from 'primevue/skeleton'

const propiedades = defineProps({
  tipo: { type: String, default: 'texto', validator: (valor) => ['texto', 'tarjeta', 'tabla', 'formulario', 'circular'].includes(valor) },
  cantidad: { type: Number, default: 1 },
  filas: { type: Number, default: 3 },
  columnas: { type: Number, default: 3 },
  ancho: String,
  alto: String,
  animado: { type: Boolean, default: true },
})

function limitarCantidad(valor, maximo) {
  return Number.isFinite(valor) ? Math.min(maximo, Math.max(0, Math.floor(valor))) : 0
}

const instancias = computed(() => limitarCantidad(propiedades.cantidad, 30))
const filasVisibles = computed(() => limitarCantidad(propiedades.filas, 30))
const columnasVisibles = computed(() => limitarCantidad(propiedades.columnas, 12))
const animacion = computed(() => propiedades.animado ? 'wave' : 'none')
</script>

<template>
  <div class="esqueleto-base" aria-hidden="true">
    <div
      v-for="indice in instancias"
      :key="indice"
      :class="['esqueleto-base__grupo', 'esqueleto-base__grupo--' + tipo]"
      :style="{ inlineSize: ancho }"
    >
      <Skeleton
        v-if="tipo === 'circular'"
        class="esqueleto-base__pieza"
        shape="circle"
        :size="ancho || alto || 'var(--erp-altura-campo)'"
        :animation="animacion"
      />
      <template v-else>
        <Skeleton
          v-if="tipo === 'tarjeta'"
          class="esqueleto-base__pieza"
          :height="alto || 'calc(2 * var(--erp-altura-fila))'"
          :animation="animacion"
        />
        <div
          v-for="fila in filasVisibles"
          :key="fila"
          class="esqueleto-base__fila"
          :style="tipo === 'tabla' && columnasVisibles ? { gridTemplateColumns: 'repeat(' + columnasVisibles + ', minmax(0, 1fr))' } : undefined"
        >
          <Skeleton v-if="tipo === 'formulario'" class="esqueleto-base__pieza" width="30%" height="var(--erp-texto-xs)" :animation="animacion" />
          <Skeleton
            v-for="columna in tipo === 'tabla' ? columnasVisibles : 1"
            :key="columna"
            class="esqueleto-base__pieza"
            :width="(tipo === 'texto' || tipo === 'tarjeta') && fila === filasVisibles ? '65%' : '100%'"
            :height="(tipo !== 'tarjeta' && alto) || (tipo === 'formulario' ? 'var(--erp-altura-campo)' : 'var(--erp-texto-base)')"
            :animation="animacion"
          />
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.esqueleto-base, .esqueleto-base__grupo, .esqueleto-base__fila { display: grid; gap: var(--erp-separacion-elementos); min-width: 0; }
.esqueleto-base__grupo { max-width: 100%; }
.esqueleto-base__grupo--tarjeta { padding: var(--erp-padding-contenedor); border: var(--erp-borde-grosor) solid var(--erp-color-borde); border-radius: var(--erp-radio-lg); }
.esqueleto-base__grupo--tabla .esqueleto-base__fila { align-items: center; min-height: var(--erp-altura-fila); }
.esqueleto-base__pieza { max-width: 100%; }
@media (prefers-reduced-motion: reduce) {
  .esqueleto-base__pieza::after { animation: none; }
}
</style>
