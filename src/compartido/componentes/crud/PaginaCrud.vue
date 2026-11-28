<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import ContenedorPagina from '@/layouts/componentes/ContenedorPagina.vue'
import EncabezadoPagina from '../estructura/EncabezadoPagina.vue'
import EstadoSolicitud from '../estados/EstadoSolicitud.vue'

const propiedades = defineProps({
  configuracion: { type: Object, default: null },
  claveTitulo: { type: String, default: '' },
  claveDescripcion: String,
  descripcion: String,
  icono: String,
  estadoSolicitud: { type: String, default: 'exitoso' },
  datos: {},
  error: Object,
  conservarDatos: Boolean,
  permitirReintentar: Boolean,
})
const emitir = defineEmits(['reintentar'])
const { t } = useI18n()
const titulo = computed(() => propiedades.claveTitulo ? t(propiedades.claveTitulo) : (propiedades.configuracion?.titulo ?? ''))
const descripcion = computed(() => propiedades.claveDescripcion
  ? t(propiedades.claveDescripcion) : propiedades.descripcion ?? propiedades.configuracion?.descripcion ?? '')
</script>

<template>
  <ContenedorPagina class="pagina-crud">
    <EncabezadoPagina :titulo="titulo" :descripcion="descripcion" :icono="icono">
      <template v-if="$slots.navegacion" #navegacion><slot name="navegacion" /></template>
      <template v-if="$slots.acciones" #acciones><slot name="acciones" /></template>
      <template v-if="$slots['contenido-adicional']" #contenido-adicional>
        <slot name="contenido-adicional" />
      </template>
    </EncabezadoPagina>
    <EstadoSolicitud
      :estado="estadoSolicitud" :datos="datos" :error="error"
      :conservar-datos="conservarDatos" :permitir-reintentar="permitirReintentar"
      @reintentar="emitir('reintentar')"
    >
      <template #default="alcance"><slot v-bind="alcance || {}" /></template>
      <template v-if="$slots.cargando" #cargando="alcance"><slot name="cargando" v-bind="alcance || {}" /></template>
      <template v-if="$slots.vacio" #vacio="alcance"><slot name="vacio" v-bind="alcance || {}" /></template>
      <template v-if="$slots.error" #error="alcance"><slot name="error" v-bind="alcance || {}" /></template>
      <template v-if="$slots.cancelado" #cancelado="alcance"><slot name="cancelado" v-bind="alcance || {}" /></template>
      <template v-if="$slots.inactivo" #inactivo="alcance"><slot name="inactivo" v-bind="alcance || {}" /></template>
    </EstadoSolicitud>
  </ContenedorPagina>
</template>
