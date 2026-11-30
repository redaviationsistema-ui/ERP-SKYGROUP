<script setup>
import { useI18n } from 'vue-i18n'
import TarjetaResumenModulo from './TarjetaResumenModulo.vue'

defineProps({
  resumenes: { type: Array, required: true },
  parcial: { type: Boolean, default: false },
})

const { t } = useI18n({ useScope: 'global' })
</script>

<template>
  <div class="resumenes-modulos" data-testid="resumenes-modulos">
    <p v-if="parcial" class="resumenes-modulos__parcial" role="status">
      {{ t('panel.resumenes.respuestaParcial') }}
    </p>
    <div class="resumenes-modulos__cuadricula">
      <TarjetaResumenModulo
        v-for="resumen in resumenes"
        :key="resumen.identificador"
        :resumen="resumen"
      />
    </div>
  </div>
</template>

<style scoped>
.resumenes-modulos { display: grid; gap: var(--erp-espacio-3); min-width: 0; }
.resumenes-modulos__cuadricula { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr)); align-items: stretch; gap: var(--erp-separacion-elementos); }
.resumenes-modulos__parcial { margin: 0; color: var(--erp-color-advertencia); font-size: var(--erp-texto-xs); }
</style>
