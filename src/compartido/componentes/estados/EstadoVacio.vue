<script setup>
import { useI18n } from 'vue-i18n'
import BotonBase from '../botones/BotonBase.vue'
import IconoBase from '../iconografia/IconoBase.vue'

defineProps({
  titulo: String,
  descripcion: String,
  icono: { type: String, default: 'informacion' },
  etiquetaAccion: String,
  mostrarAccion: Boolean,
})
const emitir = defineEmits(['accion'])
const { t } = useI18n()
</script>

<template>
  <div class="estado-vacio">
    <slot name="icono"><IconoBase v-if="icono" :nombre="icono" :tamano="24" /></slot>
    <div class="estado-vacio__texto">
      <p class="estado-vacio__titulo">{{ titulo || t('mensajes.sinRegistros') }}</p>
      <p v-if="descripcion">{{ descripcion }}</p>
      <slot />
    </div>
    <slot name="acciones">
      <BotonBase v-if="mostrarAccion && etiquetaAccion" :etiqueta="etiquetaAccion" @click="emitir('accion')" />
    </slot>
  </div>
</template>

<style scoped>
.estado-vacio {
  display: grid;
  justify-items: center;
  gap: var(--erp-separacion-elementos);
  padding: var(--erp-padding-contenedor);
  color: var(--erp-color-texto-secundario);
  text-align: center;
  overflow-wrap: anywhere;
}
.estado-vacio__texto p { margin: 0; }
.estado-vacio__texto p + p { margin-top: var(--erp-espacio-1); }
.estado-vacio__titulo { color: var(--erp-color-texto); font-weight: 600; }
</style>
