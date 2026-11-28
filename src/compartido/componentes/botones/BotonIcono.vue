<script setup>
import BotonBase from './BotonBase.vue'
import { APARIENCIAS_COMPONENTES, TAMANOS_COMPONENTES, VARIANTES_COMPONENTES } from '@/compartido/contratos/componentes.contratos'

defineOptions({ inheritAttrs: false })

defineProps({
  icono: { type: String, required: true, validator: (valor) => typeof valor === 'string' && valor.trim().length > 0 },
  etiqueta: { type: String, required: true, validator: (valor) => typeof valor === 'string' && valor.trim().length > 0 },
  variante: { type: String, default: 'secundario', validator: (valor) => VARIANTES_COMPONENTES.includes(valor) },
  apariencia: { type: String, default: 'texto', validator: (valor) => APARIENCIAS_COMPONENTES.includes(valor) },
  tamano: { type: String, default: 'normal', validator: (valor) => TAMANOS_COMPONENTES.includes(valor) },
  cargando: { type: Boolean, default: false },
  deshabilitado: { type: Boolean, default: false },
})

const emitir = defineEmits(['click'])
</script>

<template>
  <BotonBase
    v-bind="$attrs"
    :icono="icono"
    :aria-label="etiqueta"
    :title="etiqueta"
    :variante="variante"
    :apariencia="apariencia"
    :tamano="tamano"
    :cargando="cargando"
    :deshabilitado="deshabilitado"
    @click="emitir('click', $event)"
  />
</template>

<style scoped>
:deep(.boton-base) { width: var(--erp-altura-boton); min-width: var(--erp-altura-boton); padding-inline: 0.5rem; }
@media (pointer: coarse) { :deep(.boton-base) { width: max(var(--erp-altura-boton), 44px); min-width: max(var(--erp-altura-boton), 44px); min-height: max(var(--erp-altura-boton), 44px); } }
</style>
