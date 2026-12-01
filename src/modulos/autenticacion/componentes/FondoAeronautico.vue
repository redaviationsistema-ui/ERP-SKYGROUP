<script setup>
import { ref } from 'vue'

defineProps({ panel: Boolean })

const fondo = import.meta.env.VITE_ACCESO_FONDO
const fondoMovil = import.meta.env.VITE_ACCESO_FONDO_MOVIL
const imagenDisponible = ref(Boolean(fondo))
</script>

<template>
  <div class="fondo-aeronautico" :class="{ 'fondo-aeronautico--panel': panel }" aria-hidden="true">
    <picture v-if="imagenDisponible">
      <source v-if="fondoMovil" media="(max-width: 48rem)" :srcset="fondoMovil" />
      <img :src="fondo" alt="" decoding="async" @error="imagenDisponible = false" />
    </picture>
    <span class="fondo-aeronautico__lineas"></span>
  </div>
</template>

<style scoped>
.fondo-aeronautico {
  position: absolute;
  z-index: -1;
  inset: 0;
  overflow: hidden;
  border-radius: inherit;
  pointer-events: none;
  background:
    radial-gradient(ellipse at 17% 12%, color-mix(in srgb, var(--acceso-azul-claro) 24%, transparent), transparent 57%),
    linear-gradient(145deg, var(--acceso-fondo), var(--acceso-superficie));
}
.fondo-aeronautico--panel {
  --velo: var(--acceso-marino);
  background:
    radial-gradient(ellipse at 95% 0%, var(--acceso-acero), transparent 65%),
    linear-gradient(145deg, var(--acceso-azul), var(--acceso-marino));
}
picture, img { display: block; inline-size: 100%; block-size: 100%; }
img { object-fit: cover; object-position: 67% center; }
picture::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(140deg,
    color-mix(in srgb, var(--velo, var(--acceso-fondo)) 90%, transparent),
    color-mix(in srgb, var(--velo, var(--acceso-fondo)) 45%, transparent),
    var(--velo, var(--acceso-fondo)));
}
.fondo-aeronautico__lineas {
  position: absolute;
  inset: 0;
}
.fondo-aeronautico__lineas::before,
.fondo-aeronautico__lineas::after {
  content: '';
  position: absolute;
  inset: auto -19% -47% -11%;
  block-size: 72%;
  border: 1px solid color-mix(in srgb, var(--acceso-dorado) 42%, transparent);
  border-radius: 50%;
  transform: rotate(-12deg);
}
.fondo-aeronautico__lineas::after {
  inset: auto -21% -51% -9%;
  border-color: color-mix(in srgb, var(--acceso-dorado) 26%, transparent);
}
.fondo-aeronautico--panel .fondo-aeronautico__lineas::before,
.fondo-aeronautico--panel .fondo-aeronautico__lineas::after {
  inset: -32% -50% auto 39%;
  block-size: 75%;
  transform: rotate(-26deg);
}
.fondo-aeronautico--panel .fondo-aeronautico__lineas::after { inset-block-start: -36%; }
</style>
