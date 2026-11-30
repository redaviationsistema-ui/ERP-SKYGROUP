<script setup>
import { useI18n } from 'vue-i18n'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import { COLUMNAS_WIDGET_PANEL } from '../../contratos/personalizacion-panel.contratos'

defineProps({
  widget: { type: Object, required: true },
  indice: { type: Number, required: true },
  total: { type: Number, required: true },
})
const emitir = defineEmits(['visibilidad', 'columnas', 'mover'])
const { t } = useI18n({ useScope: 'global' })
</script>

<template>
  <li class="elemento-widget" :data-id="widget.id" :data-testid="`personalizacion-widget-${widget.id}`">
    <span class="elemento-widget__arrastre" aria-hidden="true">⋮⋮</span>
    <label class="elemento-widget__visibilidad">
      <input
        type="checkbox"
        :checked="widget.visible"
        :aria-label="t('panel.personalizacion.mostrarWidget', { nombre: t(widget.claveTitulo) })"
        @change="emitir('visibilidad', widget.id, $event.target.checked)"
      >
      <span>{{ t(widget.claveTitulo) }}</span>
    </label>
    <label class="elemento-widget__dimension">
      <span>{{ t('panel.personalizacion.dimension') }}</span>
      <select
        :value="widget.dimensiones.columnas"
        :aria-label="t('panel.personalizacion.dimensionWidget', { nombre: t(widget.claveTitulo) })"
        @change="emitir('columnas', widget.id, $event.target.value)"
      >
        <option v-for="columnas in COLUMNAS_WIDGET_PANEL" :key="columnas" :value="columnas">
          {{ t('panel.personalizacion.columnas', { cantidad: columnas }) }}
        </option>
      </select>
    </label>
    <div class="elemento-widget__orden" :aria-label="t('panel.personalizacion.orden')">
      <BotonBase
        apariencia="texto"
        :aria-label="t('panel.personalizacion.subir', { nombre: t(widget.claveTitulo) })"
        :title="t('panel.personalizacion.subir', { nombre: t(widget.claveTitulo) })"
        :deshabilitado="indice === 0"
        @click="emitir('mover', widget.id, 'arriba')"
      >↑</BotonBase>
      <BotonBase
        apariencia="texto"
        :aria-label="t('panel.personalizacion.bajar', { nombre: t(widget.claveTitulo) })"
        :title="t('panel.personalizacion.bajar', { nombre: t(widget.claveTitulo) })"
        :deshabilitado="indice >= total - 1"
        @click="emitir('mover', widget.id, 'abajo')"
      >↓</BotonBase>
      <span class="elemento-widget__asa">↕ {{ t('panel.personalizacion.arrastrar') }}</span>
    </div>
  </li>
</template>

<style scoped>
.elemento-widget { display: grid; grid-template-columns: auto minmax(0, 1fr) minmax(8rem, auto) auto; align-items: center; gap: var(--erp-espacio-2); padding: var(--erp-espacio-2); border: var(--erp-borde-grosor) solid var(--erp-color-borde); border-radius: var(--erp-radio-md); background: var(--erp-color-superficie); }
.elemento-widget__arrastre { color: var(--erp-color-texto-secundario); cursor: grab; user-select: none; }
.elemento-widget__visibilidad { display: flex; min-width: 0; align-items: center; gap: var(--erp-espacio-2); overflow-wrap: anywhere; }
.elemento-widget__dimension { display: flex; align-items: center; gap: var(--erp-espacio-2); color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-xs); }
.elemento-widget__dimension select { min-height: var(--erp-altura-elemento-menu); color: var(--erp-color-texto); background: var(--erp-color-superficie); border: var(--erp-borde-grosor) solid var(--erp-color-borde); border-radius: var(--erp-radio-sm); }
.elemento-widget__orden { display: flex; align-items: center; gap: var(--erp-espacio-1); }
.elemento-widget__asa { display: none; color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-xs); }
:deep(.boton-base:focus-visible), input:focus-visible, select:focus-visible { outline: 2px solid var(--erp-color-borde-activo); outline-offset: 2px; }
@media (max-width: 540px) { .elemento-widget { grid-template-columns: auto minmax(0, 1fr) auto; } .elemento-widget__dimension { grid-column: 2 / -1; } .elemento-widget__orden { grid-column: 1 / -1; justify-content: flex-end; } }
</style>
