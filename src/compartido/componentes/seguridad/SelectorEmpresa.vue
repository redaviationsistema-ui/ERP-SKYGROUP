<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import SelectorBase from '@/compartido/componentes/formularios/SelectorBase.vue'

const propiedades = defineProps({
  modelValue: { type: [String, Number], default: null },
  opciones: { type: Array, default: () => [] },
  cargando: Boolean,
  deshabilitado: Boolean,
  error: { type: [String, Object], default: null },
})
const emitir = defineEmits(['update:modelValue'])
const { t } = useI18n({ useScope: 'global' })
const opcionesVisuales = computed(() => propiedades.opciones.map((empresa) => ({
  ...empresa,
  etiqueta: empresa.nombre || empresa.razonSocial || empresa.codigo || String(empresa.id),
})))
</script>

<template>
  <SelectorBase
    id="seleccion-empresa"
    nombre-campo="empresaId"
    :etiqueta="t('contexto.empresa')"
    :ayuda="t('contexto.empresaAyuda')"
    :error="error"
    :model-value="modelValue"
    :opciones="opcionesVisuales"
    campo-etiqueta="etiqueta"
    campo-valor="id"
    :cargando="cargando"
    :deshabilitado="deshabilitado"
    :filtrable="false"
    :placeholder="t('contexto.seleccionarEmpresa')"
    formato="individual"
    v-bind="$attrs"
    @update:model-value="emitir('update:modelValue', $event)"
  />
</template>
