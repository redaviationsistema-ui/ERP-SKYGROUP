<script setup>
import { useI18n } from 'vue-i18n'
import GrupoAnimado from '@/compartido/componentes/animaciones/GrupoAnimado.vue'
import AccesoRapido from '@/compartido/componentes/navegacion/AccesoRapido.vue'

defineProps({
  accesos: { type: Array, required: true },
  verificarDestino: { type: Function, required: true },
})

const { t } = useI18n({ useScope: 'global' })
</script>

<template>
  <GrupoAnimado etiqueta="ul" escalonado class="accesos-rapidos-panel" :aria-label="t('panel.accesos.lista')" data-testid="accesos-rapidos-panel">
    <li v-for="(acceso, indice) in accesos" :key="acceso.identificador" :data-indice-movimiento="indice">
      <AccesoRapido :modulo="acceso.modulo" :verificar-destino="verificarDestino" />
    </li>
  </GrupoAnimado>
</template>

<style scoped>
.accesos-rapidos-panel { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 10.5rem), 1fr)); gap: var(--erp-separacion-elementos); margin: 0; padding: 0; list-style: none; }
</style>
