<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import SelectorBase from '@/compartido/componentes/formularios/SelectorBase.vue'

const propiedades = defineProps({
  modelValue: { type: [String, Number], default: null },
  opciones: { type: Array, default: () => [] },
  cargando: Boolean,
  deshabilitado: Boolean,
  permitirVacio: Boolean,
  error: { type: [String, Object], default: null },
})
const emitir = defineEmits(['update:modelValue'])
const { t } = useI18n({ useScope: 'global' })
const opcionesVisuales = computed(() => [
  ...(propiedades.permitirVacio ? [{ id: null, etiqueta: t('contexto.sinSucursal'), empresaId: null }] : []),
  ...propiedades.opciones.map((sucursal) => ({
    ...sucursal,
    etiqueta: sucursal.nombre || sucursal.codigo || String(sucursal.id),
  })),
])
</script>

<template>
  <SelectorBase
    id="seleccion-sucursal"
    nombre-campo="sucursalId"
    :etiqueta="t('contexto.sucursal')"
    :ayuda="t('contexto.sucursalAyuda')"
    :error="error"
    :model-value="modelValue"
    :opciones="opcionesVisuales"
    campo-etiqueta="etiqueta"
    campo-valor="id"
    :cargando="cargando"
    :deshabilitado="deshabilitado"
    :filtrable="false"
    :placeholder="t('contexto.seleccionarSucursal')"
    formato="individual"
    v-bind="$attrs"
    @update:model-value="emitir('update:modelValue', $event)"
  />
</template>
