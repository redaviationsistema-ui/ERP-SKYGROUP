<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import SelectorIdioma from '@/compartido/componentes/navegacion/SelectorIdioma.vue'
import SelectorTema from '@/compartido/componentes/preferencias/SelectorTema.vue'
import PanelPreferencias from '@/compartido/componentes/preferencias/PanelPreferencias.vue'
import { EVENTO_ABRIR_PREFERENCIAS } from '@/compartido/constantes/eventos-interfaz'

const panelAbierto = ref(false)
function abrirPreferencias() { panelAbierto.value = true }
onMounted(() => window.addEventListener(EVENTO_ABRIR_PREFERENCIAS, abrirPreferencias))
onBeforeUnmount(() => window.removeEventListener(EVENTO_ABRIR_PREFERENCIAS, abrirPreferencias))
</script>

<template>
  <div class="acciones-barra-superior">
    <div class="acciones-barra-superior__preferencias" :class="{ 'acciones-barra-superior__preferencias--ocultas': panelAbierto }">
      <SelectorIdioma :mostrar-etiqueta="false" />
      <SelectorTema compacto />
    </div>
    <slot name="busqueda" />
    <PanelPreferencias v-model="panelAbierto" />
    <slot name="notificaciones" />
    <slot name="perfil" />
  </div>
</template>

<style scoped>
.acciones-barra-superior, .acciones-barra-superior__preferencias {
  display: flex;
  align-items: center;
  gap: clamp(var(--erp-espacio-1), 1vw, var(--erp-separacion-elementos));
}
.acciones-barra-superior { min-width: 0; flex-wrap: wrap; justify-content: flex-end; }
.acciones-barra-superior__preferencias--ocultas { visibility: hidden; }
</style>
