<script setup>
import { ref } from 'vue'

defineProps({
  animacion: { type: String, default: 'fade-in', validator: (valor) => ['fade-in', 'fade-out', 'slide-up', 'slide-left', 'scale-in', 'text-fade', 'text-slide-up', 'text-reveal', 'metallic-shine', 'typewriter'].includes(valor) },
  activo: { type: Boolean, default: true },
  etiqueta: { type: String, default: 'div' },
})
const emitir = defineEmits(['inicio', 'fin', 'cancelacion'])
const elemento = ref()
function inicio(evento) { if (evento.target === elemento.value) emitir('inicio', evento) }
function fin(evento) { if (evento.target === elemento.value) emitir('fin', evento) }
function cancelar(evento) { if (evento.target === elemento.value) emitir('cancelacion', evento) }
</script>

<template>
  <component :is="etiqueta" ref="elemento" :data-movimiento="activo ? animacion : undefined"
    @animationstart="inicio" @animationend="fin" @animationcancel="cancelar">
    <slot />
  </component>
</template>
