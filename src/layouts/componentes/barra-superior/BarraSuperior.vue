<script setup>
import BusquedaGlobal from '../navegacion/BusquedaGlobal.vue'
import ControlMenu from './ControlMenu.vue'
import IdentidadSistema from './IdentidadSistema.vue'
import AccionesBarraSuperior from './AccionesBarraSuperior.vue'

defineProps({ movil: Boolean })
const emitir = defineEmits(['navegar'])
</script>

<template>
  <header class="barra-superior">
    <div class="barra-superior__inicio">
      <ControlMenu :movil="movil" />
      <IdentidadSistema>
        <template v-if="$slots.espacioTrabajo" #default><slot name="espacioTrabajo" /></template>
      </IdentidadSistema>
      <slot name="empresa" />
      <slot name="sucursal" />
    </div>
    <div class="barra-superior__centro">
      <slot name="busqueda"><BusquedaGlobal @navegar="emitir('navegar')" /></slot>
    </div>
    <AccionesBarraSuperior class="barra-superior__fin">
      <template #busqueda><slot name="contexto" /></template>
      <template #notificaciones><slot name="notificaciones" /></template>
      <template #perfil><slot name="perfil" /></template>
    </AccionesBarraSuperior>
  </header>
</template>

<style scoped>
.barra-superior {
  display: grid;
  grid-template: 'inicio centro fin' auto / minmax(0, auto) minmax(0, 1fr) auto;
  align-items: center;
  min-height: max(70px, calc(var(--erp-altura-boton) + var(--erp-espacio-6)));
  padding: var(--erp-espacio-1) var(--erp-padding-contenedor);
  column-gap: var(--erp-separacion-elementos);
  color: var(--erp-corporativo-blanco);
  border-block-end: 1px solid var(--erp-corporativo-dorado);
  background: linear-gradient(110deg, var(--erp-corporativo-azul-medianoche), var(--erp-corporativo-azul-marino));
}
.barra-superior__inicio { grid-area: inicio; min-width: 0; display: flex; align-items: center; gap: var(--erp-separacion-elementos); }
.barra-superior__centro { grid-area: centro; min-width: 0; display: flex; justify-content: center; }
.barra-superior__fin { grid-area: fin; }
@media (max-width: 767px) {
  .barra-superior {
    grid-template: 'inicio centro' auto 'fin fin' auto / minmax(0, 1fr) auto;
    row-gap: var(--erp-espacio-1);
    padding-inline: var(--erp-espacio-2);
    column-gap: var(--erp-espacio-1);
  }
  .barra-superior__inicio { gap: var(--erp-espacio-1); }
}
</style>
