<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePreferencias } from '@/compartido/composables/usePreferencias'
import { DENSIDADES_DISPONIBLES } from '@/compartido/contratos/preferencias.contratos'

const { t } = useI18n()
const { densidad, cambiarDensidad } = usePreferencias()
const seleccionada = computed({ get: () => densidad.value, set: cambiarDensidad })
</script>

<template>
  <label class="selector-densidad">
    <span>{{ t('preferencias.densidad') }}</span>
    <select v-model="seleccionada">
      <option v-for="opcion in DENSIDADES_DISPONIBLES" :key="opcion" :value="opcion">{{ t('preferencias.' + opcion) }}</option>
    </select>
  </label>
</template>

<style scoped>
.selector-densidad { display: grid; gap: var(--erp-espacio-1); font-size: var(--erp-texto-sm); font-weight: 500; }
.selector-densidad select {
  width: 100%;
  min-height: var(--erp-altura-campo);
  border: var(--erp-borde-grosor) solid var(--erp-color-borde-control);
  border-radius: var(--erp-radio-md);
  padding: var(--erp-espacio-1) var(--erp-espacio-2);
  background: var(--erp-color-superficie);
  color: var(--erp-color-texto);
  font: inherit;
  font-weight: 400;
}
.selector-densidad select:focus-visible { outline: 2px solid var(--erp-color-borde-activo); outline-offset: 2px; }
@media (pointer: coarse) { .selector-densidad select { min-height: max(44px, var(--erp-altura-campo)); } }
</style>
