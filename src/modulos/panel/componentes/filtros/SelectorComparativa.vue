<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import SelectorBase from '@/compartido/componentes/formularios/SelectorBase.vue'
import { opcionesComparativaPanel } from '../../configuraciones/periodos-panel.configuracion'

defineProps({
  modelValue: { type: String, required: true },
  deshabilitado: { type: Boolean, default: false },
})
const emitir = defineEmits(['update:modelValue'])
const { t } = useI18n({ useScope: 'global' })
const opciones = computed(() => opcionesComparativaPanel.map(({ valor, claveEtiqueta }) => ({ valor, etiqueta: t(claveEtiqueta) })))
</script>

<template>
  <SelectorBase
    id="panel-selector-comparativa"
    nombre-campo="comparativa"
    :etiqueta="t('panel.filtros.comparativa')"
    :model-value="modelValue"
    :opciones="opciones"
    campo-etiqueta="etiqueta"
    campo-valor="valor"
    :deshabilitado="deshabilitado"
    :permitir-limpiar="false"
    :aria-label="t('panel.filtros.comparativa')"
    data-testid="filtro-comparativa"
    @update:model-value="emitir('update:modelValue', $event)"
  />
</template>
