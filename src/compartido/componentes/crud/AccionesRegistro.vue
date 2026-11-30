<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import BotonBase from '../botones/BotonBase.vue'
import BotonIcono from '../botones/BotonIcono.vue'
import MenuAcciones from '../interacciones/MenuAcciones.vue'
import { accionDisponible, prepararAcciones } from '../../contratos/acciones.contratos'
import { useAutorizacion } from '@/compartido/composables/useAutorizacion'

const propiedades = defineProps({
  registro: { type: Object, required: true },
  identificador: {},
  acciones: { type: Array, default: () => [] },
  presentar: { type: String, default: 'menu', validator: (valor) => ['menu', 'botones', 'iconos'].includes(valor) },
  deshabilitado: Boolean,
  mostrarDetalle: Boolean,
  mostrarEditar: Boolean,
  detalle: { type: [String, Object, Boolean], default: false },
  editar: { type: [String, Object, Boolean], default: false },
  eliminar: { type: Boolean, default: false },
})
const emitir = defineEmits(['seleccionar', 'detalle', 'editar', 'eliminar'])
const { t } = useI18n()
const autorizacion = useAutorizacion()
const disponibles = computed(() => prepararAcciones(propiedades.acciones, 'individual')
  .filter((accion) => accionDisponible(accion, propiedades.registro, autorizacion.puede)))
const modeloMenu = computed(() => disponibles.value.map((accion) => ({
  id: accion.id,
  etiqueta: accion.claveEtiqueta ? t(accion.claveEtiqueta) : accion.etiqueta,
  icono: accion.icono,
  variante: accion.variante,
  deshabilitado: accion.deshabilitado,
})))

const seleccionar = (accion) => {
  const configurada = disponibles.value.find(({ id }) => id === accion) ?? { id: accion }
  const requisitos = configurada.requisitosAutorizacion ?? configurada.autorizacion
  if (requisitos != null && !autorizacion.puede(requisitos)) return
  emitir('seleccionar', {
    accion: configurada,
    accionId: configurada.id,
    identificador: propiedades.identificador,
    id: propiedades.identificador,
    registro: propiedades.registro,
  })
}

const accionBase = (id, destino) => {
  const accion = { id, tipo: 'navegacion', confirmar: false }
  if (destino && typeof destino === 'object') accion.destino = destino
  return accion
}
</script>

<template>
  <div class="acciones-registro" role="group" :aria-label="t('tabla.acciones')">
    <BotonBase v-if="presentar === 'botones' && mostrarDetalle"
      :etiqueta="t('acciones.verDetalle')" icono="consultar" apariencia="texto"
      variante="secundario" :deshabilitado="deshabilitado"
      @click="emitir('detalle', { accion: accionBase('detalle', detalle), id: identificador, identificador, registro })" />
    <BotonBase v-if="presentar === 'botones' && mostrarEditar"
      :etiqueta="t('acciones.editar')" icono="editar" apariencia="texto"
      variante="secundario" :deshabilitado="deshabilitado"
      @click="emitir('editar', { accion: accionBase('editar', editar), id: identificador, identificador, registro })" />
    <BotonBase v-if="presentar === 'botones' && eliminar"
      :etiqueta="t('acciones.eliminar')" icono="eliminar" apariencia="texto"
      variante="peligro" :deshabilitado="deshabilitado"
      @click="emitir('eliminar', { accion: { id: 'eliminar', tipo: 'individual', confirmar: true }, id: identificador, identificador, registro })" />
    <BotonIcono v-else-if="presentar === 'iconos' && eliminar"
      icono="eliminar" :etiqueta="t('acciones.eliminar')" variante="peligro"
      :deshabilitado="deshabilitado"
      @click="emitir('eliminar', { accion: { id: 'eliminar', tipo: 'individual', confirmar: true }, id: identificador, identificador, registro })" />
    <MenuAcciones v-if="presentar === 'menu' && modeloMenu.length"
      :acciones="modeloMenu" :deshabilitado="deshabilitado" @seleccionar="seleccionar" />
  </div>
</template>

<style scoped>
.acciones-registro { display: inline-flex; min-width: 0; flex-wrap: wrap; align-items: center; gap: var(--erp-espacio-1); }
</style>
