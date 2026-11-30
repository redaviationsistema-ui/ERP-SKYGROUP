<script setup>
import { useI18n } from 'vue-i18n'
import EsqueletoBase from '@/compartido/componentes/estados/EsqueletoBase.vue'

const { t } = useI18n({ useScope: 'global' })
</script>

<template>
  <div class="grafico-en-carga" role="status" aria-live="polite" data-testid="carga-grafico">
    <span class="grafico-en-carga__etiqueta">{{ t('estados.cargando') }}</span>
    <EsqueletoBase tipo="texto" :filas="4" alto="var(--erp-altura-elemento-menu)" />
  </div>
</template>

<style scoped>
.grafico-en-carga { display: grid; align-content: center; min-block-size: 15rem; }
.grafico-en-carga__etiqueta { position: absolute; inline-size: 1px; block-size: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
</style>
