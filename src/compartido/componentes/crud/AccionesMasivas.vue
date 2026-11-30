<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import BarraAcciones from '../botones/BarraAcciones.vue'
import BotonBase from '../botones/BotonBase.vue'
import MenuAcciones from '../interacciones/MenuAcciones.vue'
import { accionDisponible, prepararAcciones } from '../../contratos/acciones.contratos'
import { useAutorizacion } from '@/compartido/composables/useAutorizacion'

const propiedades = defineProps({
  seleccionados: { type: Array, default: () => [] },
  acciones: { type: Array, default: () => [] },
  eliminarSeleccionados: Boolean,
  ejecutando: Boolean,
  deshabilitado: Boolean,
})
const emitir = defineEmits(['seleccionar', 'limpiar', 'eliminar'])
const { t } = useI18n()
const autorizacion = useAutorizacion()
const disponibles = computed(() => prepararAcciones(propiedades.acciones, 'masiva')
  .filter((accion) => accionDisponible(accion, undefined, autorizacion.puede)))
const modeloMenu = computed(() => disponibles.value.map((accion) => ({
  id: accion.id,
  etiqueta: accion.claveEtiqueta ? t(accion.claveEtiqueta) : accion.etiqueta,
  icono: accion.icono,
  variante: accion.variante,
  deshabilitado: accion.deshabilitado,
})))
const seleccionar = (id) => {
  const accion = disponibles.value.find((elemento) => elemento.id === id) ?? { id }
  const requisitos = accion.requisitosAutorizacion ?? accion.autorizacion
  if (requisitos == null || autorizacion.puede(requisitos)) emitir('seleccionar', accion)
}
</script>

<template>
  <BarraAcciones v-if="seleccionados.length" alineacion="inicio" class="acciones-masivas">
    <template #secundarias>
      <strong role="status">{{ t('tabla.seleccionados', { cantidad: seleccionados.length }, seleccionados.length) }}</strong>
      <BotonBase variante="secundario" apariencia="texto" :etiqueta="t('acciones.limpiarSeleccion')"
        :deshabilitado="ejecutando || deshabilitado" @click="emitir('limpiar')" />
    </template>
    <template #primarias>
      <BotonBase v-if="eliminarSeleccionados" :etiqueta="t('acciones.eliminarSeleccionados')" icono="eliminar"
        variante="peligro" apariencia="contorno"
        :deshabilitado="deshabilitado || ejecutando || !seleccionados.length"
        @click="emitir('eliminar', seleccionados)" />
      <MenuAcciones v-if="modeloMenu.length" :acciones="modeloMenu"
        :deshabilitado="deshabilitado || ejecutando || !seleccionados.length" @seleccionar="seleccionar" />
      <slot :seleccionados="seleccionados" :ejecutando="ejecutando" />
    </template>
  </BarraAcciones>
</template>
