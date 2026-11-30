<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import SelectorWidgets from './SelectorWidgets.vue'

defineProps({
  grupos: { type: Array, default: () => [] },
})
const emitir = defineEmits(['visibilidad', 'columnas', 'mover', 'reordenar'])
const { t } = useI18n({ useScope: 'global' })
const contenedor = ref(null)
let sortableInstances = []
let montado = false

onMounted(async () => {
  montado = true
  try {
    const { default: Sortable } = await import('sortablejs')
    if (!montado || !contenedor.value) return
    sortableInstances = [...contenedor.value.querySelectorAll('[data-sortable-area]')].map((lista) => Sortable.create(lista, {
      animation: 120,
      handle: '.elemento-widget__arrastre',
      draggable: '.elemento-widget',
      group: { name: `personalizacion-panel-${lista.dataset.sortableArea}`, pull: false, put: false },
      onEnd: () => {
        const identificadores = [...lista.querySelectorAll(':scope > [data-id]')].map((elemento) => elemento.dataset.id)
        emitir('reordenar', lista.dataset.sortableArea, identificadores)
      },
    }))
  } catch (error) {
    console.error('[panel] No se habilitó el ordenamiento por arrastre; siguen disponibles los controles accesibles.', error)
  }
})

onBeforeUnmount(() => {
  montado = false
  sortableInstances.forEach((instancia) => instancia.destroy())
  sortableInstances = []
})
</script>

<template>
  <div ref="contenedor" class="distribucion-widgets" :aria-label="t('panel.personalizacion.listaWidgets')">
    <SelectorWidgets
      v-for="grupo in grupos"
      :key="grupo.seccion.id"
      :seccion="grupo.seccion"
      :widgets="grupo.widgets"
      @visibilidad="(identificador, visible) => emitir('visibilidad', identificador, visible)"
      @columnas="(identificador, columnas) => emitir('columnas', identificador, columnas)"
      @mover="(identificador, direccion) => emitir('mover', identificador, direccion)"
    />
  </div>
</template>

<style scoped>
.distribucion-widgets { display: grid; gap: var(--erp-espacio-4); }
</style>
