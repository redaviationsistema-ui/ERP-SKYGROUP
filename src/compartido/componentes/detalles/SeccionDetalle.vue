<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import SeccionBase from '../estructura/SeccionBase.vue'
import TarjetaBase from '../tarjetas/TarjetaBase.vue'
import CampoDetalle from './CampoDetalle.vue'
import { obtenerValorDetalle } from '@/compartido/contratos/detalles.contratos'

const propiedades = defineProps({
  seccion: { type: Object, default: () => ({}) },
  campos: { type: Array, default: () => [] },
  registro: { type: Object, required: true },
  columnas: { type: Number, default: 2 },
  tarjeta: { type: Boolean, default: true },
})
const { t } = useI18n()
const columnas = computed(() => propiedades.seccion.columnas ?? propiedades.columnas)
const titulo = computed(() => propiedades.seccion.claveTitulo ? t(propiedades.seccion.claveTitulo) : (propiedades.seccion.titulo ?? ''))
const descripcion = computed(() => propiedades.seccion.claveDescripcion ? t(propiedades.seccion.claveDescripcion) : (propiedades.seccion.descripcion ?? ''))
</script>

<template>
  <component :is="tarjeta ? TarjetaBase : SeccionBase"
    v-if="campos.length || $slots.default"
    :titulo="titulo" :subtitulo="!tarjeta ? undefined : descripcion"
    :descripcion="tarjeta ? undefined : descripcion" :icono="seccion.icono"
  >
    <dl class="seccion-detalle__campos" :style="{ '--detalle-columnas': columnas }">
      <div v-for="campo in campos" :key="campo.id" class="seccion-detalle__campo"
        :style="{ gridColumn: `span ${campo.columnas ?? 1}` }">
        <dt>{{ campo.claveEtiqueta ? t(campo.claveEtiqueta) : (campo.etiqueta ?? campo.id) }}</dt>
        <dd>
          <slot :name="'campo-' + campo.id" :campo="campo" :valor="obtenerValorDetalle(registro, campo)" :registro="registro">
            <CampoDetalle :campo="campo" :valor="obtenerValorDetalle(registro, campo)" :registro="registro" />
          </slot>
        </dd>
      </div>
    </dl>
    <slot />
  </component>
</template>

<style scoped>
.seccion-detalle__campos {
  display: grid;
  grid-template-columns: repeat(var(--detalle-columnas), minmax(0, 1fr));
  gap: var(--erp-separacion-elementos);
  margin: 0;
  min-width: 0;
}
.seccion-detalle__campo { min-width: 0; overflow-wrap: anywhere; }
.seccion-detalle__campo dt { margin-bottom: var(--erp-espacio-1); color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-sm); }
.seccion-detalle__campo dd { margin: 0; min-width: 0; color: var(--erp-color-texto); }
.seccion-detalle__texto--texto-largo { white-space: pre-wrap; }
@media (max-width: 767px) {
  .seccion-detalle__campos { grid-template-columns: minmax(0, 1fr); }
  .seccion-detalle__campo { grid-column: 1 !important; }
}
</style>
