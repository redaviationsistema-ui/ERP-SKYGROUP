<script setup>
import { computed, onBeforeUnmount, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import PanelLateral from '@/compartido/componentes/interacciones/PanelLateral.vue'
import NavegacionModulos from '@/compartido/componentes/navegacion/NavegacionModulos.vue'
import { useMenuLateral } from '@/compartido/composables/useMenuLateral'
import EncabezadoMenu from './EncabezadoMenu.vue'

const propiedades = defineProps({ habilitado: Boolean })
const emitir = defineEmits(['cerrar'])
const { t } = useI18n()
const { menuMovilAbierto, cerrarMenuMovil } = useMenuLateral()

const visible = computed({
  get: () => propiedades.habilitado && menuMovilAbierto.value,
  set: (valor) => { if (!valor) cerrarMenuMovil() },
})

watch([() => propiedades.habilitado, menuMovilAbierto], ([habilitado, abierto]) => {
  if (!habilitado && abierto) cerrarMenuMovil()
})

onBeforeUnmount(cerrarMenuMovil)
</script>

<template>
  <PanelLateral
    id="navegacion-movil"
    v-model="visible"
    :aria-label="t('navegacion.modulosEmpresariales')"
    class="menu-movil__panel"
    posicion="izquierda"
    tamano="pequeno"
    cerrar-al-exterior
    @cerrar="emitir('cerrar')"
  >
    <template #encabezado><EncabezadoMenu @navegar="cerrarMenuMovil" /></template>
    <NavegacionModulos @navegar="cerrarMenuMovil" />
  </PanelLateral>
</template>

<style>
.menu-movil__panel.superficie-interaccion--panel {
  width: min(var(--dimension-interaccion), calc(100vw - var(--erp-altura-barra-superior)));
}
@media (min-width: 768px) {
  .p-drawer-mask:has(> .menu-movil__panel) { display: none; }
  .menu-movil__panel { transition-duration: 0s; }
}
@media (prefers-reduced-motion: reduce) {
  .menu-movil__panel,
  .p-drawer-mask:has(> .menu-movil__panel) {
    animation-duration: 0s;
    transition-duration: 0s;
  }
}
</style>
