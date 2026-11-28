<script setup>
import { useI18n } from 'vue-i18n'
import ContenedorPagina from '@/layouts/componentes/ContenedorPagina.vue'
import EncabezadoPagina from '../estructura/EncabezadoPagina.vue'
import TablaDatos from '../tablas/TablaDatos.vue'

defineProps({
  claveTitulo: { type: String, required: true },
  descripcion: String,
  icono: String,
  tabla: { type: Object, required: true },
})
const emitir = defineEmits(['actualizarSeleccion', 'cambiarOrdenamiento', 'reintentar'])
const { t } = useI18n()
const nombreSlotTabla = (nombre) => nombre === 'acciones-registro' ? 'acciones' : nombre
</script>

<template>
  <ContenedorPagina>
    <EncabezadoPagina :titulo="t(claveTitulo)" :descripcion="descripcion" :icono="icono">
      <template v-if="$slots.acciones" #acciones><slot name="acciones" /></template>
    </EncabezadoPagina>
    <slot name="filtros" />
    <TablaDatos
      :etiqueta="t(claveTitulo)"
      v-bind="tabla"
      @actualizar-seleccion="emitir('actualizarSeleccion', $event)"
      @cambiar-ordenamiento="emitir('cambiarOrdenamiento', $event)"
      @reintentar="emitir('reintentar')"
    >
      <template v-for="nombre in Object.keys($slots).filter((clave) => clave.startsWith('celda-') || ['acciones-registro', 'vacio', 'error'].includes(clave))" #[nombreSlotTabla(nombre)]="alcance">
        <slot :name="nombre" v-bind="alcance || {}" />
      </template>
    </TablaDatos>
    <slot name="paginacion" />
    <slot />
  </ContenedorPagina>
</template>

<style scoped>
.contenedor-pagina { grid-template-columns: minmax(0, 1fr); }
</style>
