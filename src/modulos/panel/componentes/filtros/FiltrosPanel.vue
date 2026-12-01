<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import EntradaFecha from '@/compartido/componentes/formularios/EntradaFecha.vue'
import SelectorPeriodo from './SelectorPeriodo.vue'
import SelectorComparativa from './SelectorComparativa.vue'
import ResumenFiltrosPanel from './ResumenFiltrosPanel.vue'

const propiedades = defineProps({
  modelValue: { type: Object, required: true },
  periodoAplicado: { type: Object, default: null },
  cargando: { type: Boolean, default: false },
  cambiosPendientes: { type: Boolean, default: false },
  puedeRestablecer: { type: Boolean, default: false },
  errorValidacion: { type: String, default: '' },
  contextoDisponible: { type: Boolean, default: false },
})
const emitir = defineEmits(['update:modelValue', 'aplicar', 'restablecer', 'actualizar'])
const { t } = useI18n({ useScope: 'global' })
const rangoPersonalizado = computed(() => propiedades.modelValue.periodoId === 'personalizado')
const deshabilitado = computed(() => propiedades.cargando || !propiedades.contextoDisponible)

function cambiar(cambio) {
  emitir('update:modelValue', { ...propiedades.modelValue, ...cambio })
}
</script>

<template>
  <section class="filtros-panel" :aria-label="t('panel.filtros.titulo')" data-testid="filtros-panel">
    <div class="filtros-panel__controles">
      <SelectorPeriodo
        :model-value="modelValue.periodoId"
        :deshabilitado="deshabilitado"
        :error="errorValidacion"
        @update:model-value="cambiar({ periodoId: $event })"
      />
      <template v-if="rangoPersonalizado">
        <EntradaFecha
          id="panel-fecha-inicial"
          nombre-campo="fechaInicial"
          :etiqueta="t('panel.filtros.fechaInicial')"
          :model-value="modelValue.fechaInicial || ''"
          :deshabilitado="deshabilitado"
          :permitir-limpiar="false"
          :error="errorValidacion"
          data-testid="filtro-fecha-inicial"
          @update:model-value="cambiar({ fechaInicial: $event })"
        />
        <EntradaFecha
          id="panel-fecha-final"
          nombre-campo="fechaFinal"
          :etiqueta="t('panel.filtros.fechaFinal')"
          :model-value="modelValue.fechaFinal || ''"
          :deshabilitado="deshabilitado"
          :permitir-limpiar="false"
          :error="errorValidacion"
          data-testid="filtro-fecha-final"
          @update:model-value="cambiar({ fechaFinal: $event })"
        />
      </template>
      <SelectorComparativa
        :model-value="modelValue.comparativa"
        :deshabilitado="deshabilitado"
        @update:model-value="cambiar({ comparativa: $event })"
      />
      <div class="filtros-panel__acciones">
        <BotonBase
          :etiqueta="t('panel.filtros.aplicar')"
          :deshabilitado="deshabilitado || !cambiosPendientes || Boolean(errorValidacion)"
          :cargando="cargando"
          data-testid="aplicar-filtros"
          @click="emitir('aplicar')"
        />
        <BotonBase
          :etiqueta="t('panel.filtros.restablecer')"
          apariencia="contorno"
          :deshabilitado="deshabilitado || !puedeRestablecer"
          data-testid="restablecer-filtros"
          @click="emitir('restablecer')"
        />
        <BotonBase
          :etiqueta="t('panel.filtros.actualizar')"
          icono="acciones.actualizar"
          apariencia="texto"
          :deshabilitado="deshabilitado"
          :cargando="cargando"
          data-testid="actualizar-panel"
          @click="emitir('actualizar')"
        />
      </div>
    </div>
    <p v-if="errorValidacion" class="filtros-panel__error" role="alert">{{ errorValidacion }}</p>
    <p v-else-if="!contextoDisponible" class="filtros-panel__error" role="status">{{ t('panel.filtros.contextoRequerido') }}</p>
    <ResumenFiltrosPanel :periodo="periodoAplicado" />
    <p v-if="cargando" class="filtros-panel__cargando" role="status" aria-live="polite">{{ t('panel.filtros.consultando') }}</p>
  </section>
</template>

<style scoped>
.filtros-panel { display: grid; width: 100%; min-width: 0; gap: var(--erp-espacio-2); }
.filtros-panel__controles { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 13rem), auto)); align-items: end; gap: var(--erp-espacio-3); }
.filtros-panel__acciones { grid-column: 1 / -1; display: flex; min-width: 0; flex-wrap: wrap; align-items: end; gap: var(--erp-espacio-2); }
.filtros-panel__error { margin: 0; color: var(--erp-color-error); font-size: var(--erp-texto-xs); }
.filtros-panel__cargando { margin: 0; color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-xs); }
@media (min-width: 77rem) {
  .filtros-panel__controles { grid-template-columns: repeat(auto-fit, minmax(12rem, auto)); }
  .filtros-panel__acciones { grid-column: auto; }
}
</style>
