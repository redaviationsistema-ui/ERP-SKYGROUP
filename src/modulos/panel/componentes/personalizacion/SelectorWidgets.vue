<script setup>
import { useI18n } from 'vue-i18n'
import ElementoWidget from './ElementoWidget.vue'

defineProps({
  seccion: { type: Object, required: true },
  widgets: { type: Array, default: () => [] },
})
const emitir = defineEmits(['visibilidad', 'columnas', 'mover'])
const { t } = useI18n({ useScope: 'global' })
</script>

<template>
  <section class="selector-widgets" :aria-labelledby="`personalizacion-${seccion.id}`">
    <h3 :id="`personalizacion-${seccion.id}`">{{ t(seccion.claveTitulo) }}</h3>
    <ol class="selector-widgets__lista" :data-sortable-area="seccion.id" :aria-label="t(seccion.claveTitulo)">
      <ElementoWidget
        v-for="(widget, indice) in widgets"
        :key="widget.id"
        :widget="widget"
        :indice="indice"
        :total="widgets.length"
        @visibilidad="(identificador, visible) => emitir('visibilidad', identificador, visible)"
        @columnas="(identificador, columnas) => emitir('columnas', identificador, columnas)"
        @mover="(identificador, direccion) => emitir('mover', identificador, direccion)"
      />
    </ol>
  </section>
</template>

<style scoped>
.selector-widgets { display: grid; gap: var(--erp-espacio-2); }
.selector-widgets h3 { margin: 0; font-size: var(--erp-texto-sm); }
.selector-widgets__lista { display: grid; gap: var(--erp-espacio-2); margin: 0; padding: 0; list-style: none; }
</style>
