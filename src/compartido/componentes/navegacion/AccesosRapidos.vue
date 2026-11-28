<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import TarjetaBase from '../tarjetas/TarjetaBase.vue'
import AccesoRapido from './AccesoRapido.vue'
import { useModulos } from '../../composables/useModulos'

const propiedades = defineProps({ modulos: { type: Array, default: () => [] }, titulo: String })
const { t } = useI18n()
const { modulosNavegables } = useModulos()
const accesos = computed(() => [...new Set(propiedades.modulos.map((modulo) => modulo?.id ?? modulo))]
  .map((id) => modulosNavegables.value.find((modulo) => modulo.id === id)).filter(Boolean))
</script>

<template>
  <TarjetaBase v-if="accesos.length" :titulo="titulo || t('navegacion.accesosRapidos')">
    <template v-if="$slots.acciones" #acciones><slot name="acciones" /></template>
    <ul class="accesos-rapidos">
      <li v-for="modulo in accesos" :key="modulo.id"><AccesoRapido :modulo="modulo" /></li>
    </ul>
  </TarjetaBase>
</template>

<style scoped>
.accesos-rapidos { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 10rem), 1fr)); gap: var(--erp-separacion-elementos); list-style: none; margin: 0; padding: 0; }
</style>
