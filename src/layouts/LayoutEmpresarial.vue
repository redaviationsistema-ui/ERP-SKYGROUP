<script setup>
import '@/recursos/estilos/entorno-empresarial.css'
import { useTemplateRef, watch } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useMediaQuery } from '@vueuse/core'
import NavegacionContextual from './componentes/navegacion/NavegacionContextual.vue'
import BarraSuperior from './componentes/barra-superior/BarraSuperior.vue'
import { useMenuLateral } from '@/compartido/composables/useMenuLateral'
import ContenedorPrincipal from './componentes/ContenedorPrincipal.vue'
import PiePagina from './componentes/PiePagina.vue'
import MenuLateral from './componentes/menu/MenuLateral.vue'
import MenuMovil from './componentes/menu/MenuMovil.vue'
import IndicadorContexto from './componentes/barra-superior/IndicadorContexto.vue'
import MenuUsuario from './componentes/barra-superior/MenuUsuario.vue'

defineProps({ mostrarPie: Boolean })

const { t } = useI18n()
const ruta = useRoute()
const principal = useTemplateRef('principal')
const esMovil = useMediaQuery('(max-width: 767px)')
const { menuLateralColapsado, menuMovilAbierto, cerrarMenuMovil } = useMenuLateral()
let enfocarAlCerrarMovil = false

watch(() => ruta.fullPath, () => {
  if (menuMovilAbierto.value) {
    enfocarAlCerrarMovil = true
    cerrarMenuMovil()
  } else if (!enfocarAlCerrarMovil) {
    principal.value?.enfocar()
  }
  principal.value?.restablecerDesplazamiento()
}, { flush: 'post' })

function alCerrarMovil() {
  if (enfocarAlCerrarMovil || !esMovil.value) principal.value?.enfocar()
  enfocarAlCerrarMovil = false
}
</script>

<template>
  <div
    class="layout-empresarial"
    :class="{ 'layout-empresarial--colapsado': menuLateralColapsado }"
  >
    <a class="salto-contenido" href="#contenido-principal" @click.prevent="principal?.enfocar()">
      {{ t('navegacion.saltarContenido') }}
    </a>

    <BarraSuperior class="layout-empresarial__encabezado" :movil="esMovil" @navegar="principal?.enfocar()">
      <template #contexto><IndicadorContexto /></template>
      <template #perfil><MenuUsuario /></template>
    </BarraSuperior>
    <MenuMovil :habilitado="esMovil" @cerrar="alCerrarMovil" />

    <MenuLateral
      v-if="!esMovil"
      class="layout-empresarial__lateral"
      :compacta="menuLateralColapsado"
      :control-en-pie="false"
    />

    <ContenedorPrincipal ref="principal" class="layout-empresarial__contenido">
      <NavegacionContextual v-if="ruta.name !== 'panel'" />
      <RouterView />
    </ContenedorPrincipal>

    <PiePagina v-if="mostrarPie || $slots.pie" class="layout-empresarial__pie">
      <slot name="pie" />
    </PiePagina>
  </div>
</template>

<style scoped>
.layout-empresarial {
  --ancho-lateral: var(--erp-ancho-menu-lateral);
  display: grid;
  grid-template: "encabezado encabezado" auto "lateral contenido" minmax(0, 1fr) "pie pie" auto / var(--ancho-lateral) minmax(0, 1fr);
  height: 100vh;
  height: 100dvh;
  background: var(--erp-entorno-fondo, var(--erp-color-fondo));
}
.layout-empresarial--colapsado { --ancho-lateral: var(--erp-ancho-menu-colapsado); }
.layout-empresarial__encabezado { grid-area: encabezado; }
.layout-empresarial__lateral { grid-area: lateral; }
.layout-empresarial__contenido { grid-area: contenido; }
.layout-empresarial__pie { grid-area: pie; }
.salto-contenido { position: fixed; z-index: 1; inset: var(--erp-espacio-2) auto auto var(--erp-espacio-2); padding: var(--erp-espacio-2); color: var(--erp-color-texto-sobre-primario); background: var(--erp-color-primario); }
.salto-contenido:not(:focus) { clip-path: inset(50%); }
.salto-contenido:focus-visible { outline: 2px solid var(--erp-color-borde-activo); outline-offset: 2px; }

@media (prefers-reduced-motion: no-preference) and (min-width: 768px) {
  .layout-empresarial { transition: grid-template-columns var(--movimiento-medio) var(--curva-premium); }
}
@media (max-width: 767px) {
  .layout-empresarial {
    grid-template: "encabezado" auto "contenido" minmax(0, 1fr) "pie" auto / minmax(0, 1fr);
  }
  .layout-empresarial__lateral { display: none; }
}
</style>
