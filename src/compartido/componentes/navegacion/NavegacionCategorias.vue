<script setup>
import { computed, nextTick, ref, useId, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'

const propiedades = defineProps({
  etiqueta: { type: String, required: true },
  grupos: { type: Array, required: true },
})
const rutaActual = useRoute()
const id = useId()
const navegacion = ref(null)
const abierto = ref(null)
const activa = computed(() => propiedades.grupos.flatMap(({ id: grupo, secciones }) =>
  secciones.map((seccion) => ({ ...seccion, grupo })))
  .filter(({ ruta }) => rutaActual.path === ruta || rutaActual.path.startsWith(ruta + '/'))
  .sort((a, b) => b.ruta.length - a.ruta.length)[0])

watch([() => rutaActual.path, () => activa.value?.grupo], () => {
  abierto.value = activa.value?.grupo ?? null
}, { immediate: true })

function alternar(grupo) {
  abierto.value = abierto.value === grupo ? null : grupo
}

function cerrar(evento) {
  if (!abierto.value) return
  evento.stopPropagation()
  const disparador = navegacion.value?.querySelector(`[data-grupo="${abierto.value}"]`)
  abierto.value = null
  void nextTick(() => disparador?.focus())
}
</script>

<template>
  <nav ref="navegacion" class="navegacion-categorias" :aria-label="etiqueta" @keydown.esc="cerrar">
    <div class="navegacion-categorias__categorias">
      <button v-for="grupo in grupos" :id="`${id}-boton-${grupo.id}`" :key="grupo.id" type="button" :data-grupo="grupo.id"
        :aria-expanded="abierto === grupo.id" :aria-controls="`${id}-${grupo.id}`"
        :class="{ 'categoria-activa': activa?.grupo === grupo.id }" @click="alternar(grupo.id)">
        {{ grupo.titulo }}<span class="navegacion-categorias__flecha" aria-hidden="true"></span>
      </button>
    </div>
    <ul v-for="grupo in grupos" v-show="abierto === grupo.id" :id="`${id}-${grupo.id}`" :key="grupo.id"
      :aria-labelledby="`${id}-boton-${grupo.id}`">
      <li v-for="seccion in grupo.secciones" :key="seccion.nombreRuta">
        <RouterLink :to="{ name: seccion.nombreRuta }" :aria-current="activa?.nombreRuta === seccion.nombreRuta ? 'page' : undefined">
          {{ seccion.titulo }}
        </RouterLink>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
.navegacion-categorias { min-width: 0; padding: var(--erp-espacio-1); border: var(--erp-borde-grosor) solid var(--erp-color-borde); border-radius: var(--erp-radio-tarjeta); background: var(--erp-color-superficie); }
.navegacion-categorias__categorias { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 9rem), 1fr)); gap: var(--erp-espacio-1); }
.navegacion-categorias button, .navegacion-categorias a { min-height: 2.25rem; display: flex; align-items: center; padding: var(--erp-espacio-1) var(--erp-espacio-2); border-radius: var(--erp-radio-control); color: var(--erp-color-texto); font-size: var(--erp-texto-sm); text-decoration: none; overflow-wrap: anywhere; }
.navegacion-categorias button { justify-content: space-between; gap: var(--erp-espacio-2); border: 0; background: transparent; font-weight: 600; text-align: start; cursor: pointer; }
.navegacion-categorias__flecha { flex: none; width: .4rem; height: .4rem; margin-inline-end: .2rem; border: solid currentColor; border-width: 0 1.5px 1.5px 0; transform: rotate(45deg); }
.navegacion-categorias button[aria-expanded="true"] .navegacion-categorias__flecha { transform: rotate(225deg); }
.navegacion-categorias ul { display: flex; flex-wrap: wrap; gap: var(--erp-espacio-1); margin: var(--erp-espacio-1) 0 0; padding: var(--erp-espacio-1) 0 0; list-style: none; border-block-start: var(--erp-borde-grosor) solid var(--erp-color-borde); }
.navegacion-categorias button:is(:hover, [aria-expanded="true"], .categoria-activa), .navegacion-categorias a:is(:hover, [aria-current="page"]) { color: var(--erp-color-primario); background: var(--erp-color-superficie-secundaria); }
.navegacion-categorias a[aria-current="page"] { font-weight: 700; }
.navegacion-categorias :is(a, button):focus-visible { outline: 2px solid var(--erp-color-borde-activo); outline-offset: -2px; }
@media (pointer: coarse) { .navegacion-categorias :is(a, button) { min-height: 44px; } }
</style>
