<script setup>
import SuperficieDialogo from './SuperficieDialogo.vue'
import { propiedadesSuperficie } from '../../contratos/interacciones.contratos'

const propiedades = defineProps({ ...propiedadesSuperficie, maximizable: Boolean, enfocarContenido: Boolean, interceptarCierre: Boolean })
const emitir = defineEmits(['update:modelValue', 'abrir', 'cerrar', 'solicitarCierre'])
</script>

<template>
  <SuperficieDialogo v-bind="propiedades"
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
