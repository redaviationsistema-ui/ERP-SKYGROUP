<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import SelectorBase from '@/compartido/componentes/formularios/SelectorBase.vue'
import { opcionesPeriodoPanel } from '../../configuraciones/periodos-panel.configuracion'

defineProps({
  modelValue: { type: String, required: true },
  deshabilitado: { type: Boolean, default: false },
  error: { type: String, default: '' },
})
const emitir = defineEmits(['update:modelValue'])
const { t } = useI18n({ useScope: 'global' })
const opciones = computed(() => opcionesPeriodoPanel.map(({ valor, claveEtiqueta }) => ({ valor, etiqueta: t(claveEtiqueta) })))
</script>

<template>
  <SelectorBase
    id="panel-selector-periodo"
    nombre-campo="periodoId"
    :etiqueta="t('panel.filtros.periodo')"
    :model-value="modelValue"
    :opciones="opciones"
    campo-etiqueta="etiqueta"
    campo-valor="valor"
    :deshabilitado="deshabilitado"
    :error="error || null"
    :permitir-limpiar="false"
    :aria-label="t('panel.filtros.periodo')"
    data-testid="filtro-periodo"
    @update:model-value="emitir('update:modelValue', $event)"
  />
</template>
