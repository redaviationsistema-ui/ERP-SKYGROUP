<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import BarraAcciones from '../botones/BarraAcciones.vue'
import BotonBase from '../botones/BotonBase.vue'
import MenuAcciones from '../interacciones/MenuAcciones.vue'
import { useAutorizacion } from '@/compartido/composables/useAutorizacion'

const propiedades = defineProps({
  acciones: { type: Array, default: () => [] },
  mostrarRegreso: { type: Boolean, default: true },
  mostrarEditar: Boolean,
  mostrarRecargar: Boolean,
  regresar: { type: [String, Object, Boolean], default: true },
  editar: { type: [String, Object, Boolean], default: false },
  recargar: { type: [String, Object, Boolean], default: false },
  deshabilitado: Boolean,
})
const emitir = defineEmits(['regresar', 'editar', 'recargar', 'seleccionar'])
const { t } = useI18n()
const autorizacion = useAutorizacion()

const accionesAdicionales = computed(() => propiedades.acciones.filter((accion) =>
  accion.visible !== false && accion.id !== 'regresar' && accion.id !== 'editar' && accion.id !== 'recargar'
    && autorizacion.puede(accion.requisitosAutorizacion ?? accion.autorizacion)))
const menuAcciones = computed(() => accionesAdicionales.value.map((accion) => ({
  id: accion.id,
  etiqueta: accion.claveEtiqueta ? t(accion.claveEtiqueta) : accion.etiqueta,
  icono: accion.icono,
  variante: accion.variante,
  deshabilitado: accion.deshabilitado,
})))

function destino(valor, defecto) {
  if (valor === true) return defecto
  return typeof valor === 'string' || (valor && typeof valor === 'object') ? valor : null
}
function seleccionar(id) {
  const accion = accionesAdicionales.value.find((elemento) => elemento.id === id)
  const requisitos = accion?.requisitosAutorizacion ?? accion?.autorizacion
  if (accion && (requisitos == null || autorizacion.puede(requisitos))) emitir('seleccionar', id)
}
</script>

<template>
  <BarraAcciones>
    <template #secundarias>
      <RouterLink v-if="mostrarRegreso && destino(regresar, null)" :to="destino(regresar, null)"
        custom v-slot="{ navigate }">
        <BotonBase :etiqueta="t('acciones.regresar')" icono="regresar" variante="secundario"
          apariencia="texto" :deshabilitado="deshabilitado" @click="navigate" />
      </RouterLink>
      <BotonBase v-else-if="mostrarRegreso" :etiqueta="t('acciones.regresar')" icono="regresar"
        variante="secundario" apariencia="texto" :deshabilitado="deshabilitado" @click="emitir('regresar')" />
      <slot name="secundarias" />
    </template>
    <template #primarias>
      <slot name="adicionales" />
      <RouterLink v-if="mostrarEditar && destino(editar, null)" :to="destino(editar, null)"
        custom v-slot="{ navigate }">
        <BotonBase :etiqueta="t('acciones.editar')" icono="editar" :deshabilitado="deshabilitado" @click="navigate" />
      </RouterLink>
      <BotonBase v-else-if="mostrarEditar" :etiqueta="t('acciones.editar')" icono="editar"
        :deshabilitado="deshabilitado" @click="emitir('editar')" />
      <BotonBase v-if="mostrarRecargar" :etiqueta="t('acciones.recargar')" icono="actualizar"
        variante="secundario" apariencia="contorno" :deshabilitado="deshabilitado" @click="emitir('recargar')" />
      <MenuAcciones v-if="menuAcciones.length" :acciones="menuAcciones" :deshabilitado="deshabilitado"
        @seleccionar="seleccionar" />
      <slot name="primarias" />
    </template>
  </BarraAcciones>
</template>
