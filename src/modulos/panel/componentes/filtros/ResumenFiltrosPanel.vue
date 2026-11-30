<script setup>
import { useI18n } from 'vue-i18n'
import { useFormatosRegionales } from '@/compartido/composables/useFormatosRegionales'

defineProps({
  periodo: { type: Object, default: null },
})
const { t } = useI18n({ useScope: 'global' })
const formatos = useFormatosRegionales()
</script>

<template>
  <div v-if="periodo" class="resumen-filtros" data-testid="resumen-filtros" aria-live="polite">
    <span class="resumen-filtros__titulo">{{ t('panel.filtros.resumen') }}</span>
    <span>
      {{ t(`panel.filtros.periodos.${periodo.periodoId}`) }}:
      {{ formatos.formatearFecha(periodo.fechaInicial, 'short') }} –
      {{ formatos.formatearFecha(periodo.fechaFinal, 'short') }}
    </span>
    <span>{{ t(`panel.filtros.comparativas.${periodo.comparativa}`) }}</span>
  </div>
</template>

<style scoped>
.resumen-filtros { display: flex; min-width: 0; flex-wrap: wrap; gap: var(--erp-espacio-1) var(--erp-espacio-3); color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-xs); }
.resumen-filtros__titulo { color: var(--erp-color-texto); font-weight: 600; }
</style>
