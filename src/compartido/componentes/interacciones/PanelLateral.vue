<script setup>
import SuperficieDialogo from './SuperficieDialogo.vue'
import { POSICIONES_PANEL, propiedadesSuperficie } from '../../contratos/interacciones.contratos'

const propiedades = defineProps({
  ...propiedadesSuperficie,
  posicion: { type: String, default: 'derecha', validator: (valor) => Object.hasOwn(POSICIONES_PANEL, valor) },
})
const emitir = defineEmits(['update:modelValue', 'abrir', 'cerrar', 'solicitarCierre'])
</script>

<template>
  <SuperficieDialogo v-bind="propiedades" panel
    @update:model-value="emitir('update:modelValue', $event)"
    @abrir="emitir('abrir')"
    @cerrar="emitir('cerrar', $event)"
    @solicitar-cierre="emitir('solicitarCierre', $event)"
  >
    <template v-for="(_, nombre) in $slots" #[nombre]="alcance">
      <slot :name="nombre" v-bind="alcance || {}" />
    </template>
  </SuperficieDialogo>
</template>
