<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import PanelLateral from '@/compartido/componentes/interacciones/PanelLateral.vue'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import DistribucionWidgets from './DistribucionWidgets.vue'

const propiedades = defineProps({
  modelValue: { type: Boolean, default: false },
  grupos: { type: Array, default: () => [] },
  errorPersistencia: { type: Boolean, default: false },
})
const emitir = defineEmits(['cancelar', 'guardar', 'restablecer', 'visibilidad', 'columnas', 'mover', 'reordenar'])
const { t } = useI18n({ useScope: 'global' })
const cantidadWidgets = computed(() => propiedades.grupos.reduce((total, grupo) => total + grupo.widgets.length, 0))
</script>

<template>
  <PanelLateral
    :model-value="modelValue"
    class="panel-personalizacion"
    posicion="derecha"
    tamano="extragrande"
    :titulo="t('panel.personalizacion.titulo')"
    :descripcion="t('panel.personalizacion.descripcion', { cantidad: cantidadWidgets })"
    icono="modulos.configuracion"
    interceptar-cierre
    @solicitar-cierre="emitir('cancelar')"
    @update:model-value="(abierta) => !abierta && emitir('cancelar')"
  >
    <p v-if="errorPersistencia" class="panel-personalizacion__error" role="alert">
      {{ t('panel.personalizacion.errorPersistencia') }}
    </p>
    <DistribucionWidgets
      v-if="modelValue"
      :grupos="grupos"
      @visibilidad="(identificador, visible) => emitir('visibilidad', identificador, visible)"
      @columnas="(identificador, columnas) => emitir('columnas', identificador, columnas)"
      @mover="(identificador, direccion) => emitir('mover', identificador, direccion)"
      @reordenar="(area, identificadores) => emitir('reordenar', area, identificadores)"
    />
    <template #acciones>
      <div class="panel-personalizacion__acciones">
        <BotonBase :etiqueta="t('panel.personalizacion.restablecer')" apariencia="texto" @click="emitir('restablecer')" />
        <span class="panel-personalizacion__grupo-acciones">
          <BotonBase :etiqueta="t('acciones.cancelar')" apariencia="contorno" @click="emitir('cancelar')" />
          <BotonBase :etiqueta="t('panel.personalizacion.guardar')" icono="acciones.guardar" @click="emitir('guardar')" />
        </span>
      </div>
    </template>
  </PanelLateral>
</template>

<style scoped>
.panel-personalizacion__acciones { display: flex; flex-wrap: wrap; justify-content: space-between; gap: var(--erp-espacio-2); }
.panel-personalizacion__grupo-acciones { display: flex; flex-wrap: wrap; gap: var(--erp-espacio-2); }
.panel-personalizacion__error { padding: var(--erp-espacio-2); border-inline-start: 3px solid var(--erp-color-advertencia); color: var(--erp-color-texto); background: var(--erp-color-superficie-secundaria); }
</style>
