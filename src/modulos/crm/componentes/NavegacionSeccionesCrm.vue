<script setup>
import { computed, nextTick, ref, useId, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAutorizacion } from '@/compartido/composables/useAutorizacion'
import { ACCESOS_CRM, GRUPOS_CRM, SECCIONES_CRM } from '../configuraciones/crm.configuracion'
import { useEstadoCrm } from '../composables/useEstadoCrm'

const rutaActual = useRoute()
const router = useRouter()
const { t } = useI18n()
const { puede } = useAutorizacion()
const { demostracion } = useEstadoCrm()
const id = useId()
const navegacion = ref(null)
const abierto = ref(null)
const enlaces = computed(() => [
  ...SECCIONES_CRM.map((seccion) => ({ ...seccion, claveTitulo: `${seccion.clave}.titulo` })),
  ...ACCESOS_CRM,
].flatMap((seccion) => {
  if (!router.hasRoute(seccion.nombreRuta) || (seccion.soloDemostracion && !demostracion.value)) return []
  const destino = router.resolve({ name: seccion.nombreRuta })
  return puede(destino.meta.requisitosAutorizacion) ? [{ ...seccion, ruta: destino.path }] : []
}))
const grupos = computed(() => GRUPOS_CRM.map((grupo) => ({
  id: grupo,
  titulo: t(`crm.grupos.${grupo}`),
  secciones: enlaces.value.filter((seccion) => seccion.grupo === grupo).sort((a, b) => a.orden - b.orden),
})).filter(({ secciones }) => secciones.length))
const activa = computed(() => enlaces.value.filter(({ ruta }) => rutaActual.path === ruta || rutaActual.path.startsWith(ruta + '/'))
  .sort((a, b) => b.ruta.length - a.ruta.length)[0])

watch([() => rutaActual.path, () => activa.value?.grupo], () => {
  abierto.value = activa.value?.grupo ?? null
}, { immediate: true })

function alternar(grupo) { abierto.value = abierto.value === grupo ? null : grupo }
function cerrar() {
  if (!abierto.value) return
  const disparador = navegacion.value?.querySelector(`[data-grupo="${abierto.value}"]`)
  abierto.value = null
  void nextTick(() => disparador?.focus())
}
</script>

<template>
  <nav ref="navegacion" class="navegacion-secciones-crm" :aria-label="t('crm.navegacion')" @keydown.esc.stop="cerrar">
    <div class="navegacion-secciones-crm__categorias">
      <button v-for="grupo in grupos" :id="`${id}-boton-${grupo.id}`" :key="grupo.id" type="button" :data-grupo="grupo.id"
        :aria-expanded="abierto === grupo.id" :aria-controls="`${id}-${grupo.id}`"
        :class="{ 'categoria-activa': activa?.grupo === grupo.id }" @click="alternar(grupo.id)">
        {{ grupo.titulo }}<span class="navegacion-secciones-crm__flecha" aria-hidden="true"></span>
      </button>
    </div>
    <ul v-for="grupo in grupos" v-show="abierto === grupo.id" :id="`${id}-${grupo.id}`" :key="grupo.id"
      :aria-labelledby="`${id}-boton-${grupo.id}`">
      <li v-for="seccion in grupo.secciones" :key="seccion.nombreRuta">
        <RouterLink :to="{ name: seccion.nombreRuta }" :aria-current="activa?.nombreRuta === seccion.nombreRuta ? 'page' : undefined">
          {{ t(seccion.claveTitulo) }}
        </RouterLink>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
.navegacion-secciones-crm { min-width: 0; padding: var(--erp-espacio-1); border: var(--erp-borde-grosor) solid var(--erp-color-borde); border-radius: var(--erp-radio-tarjeta); background: var(--erp-color-superficie); }
.navegacion-secciones-crm__categorias { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 9rem), 1fr)); gap: var(--erp-espacio-1); }
.navegacion-secciones-crm button, .navegacion-secciones-crm a { min-height: 2.25rem; display: flex; align-items: center; padding: var(--erp-espacio-1) var(--erp-espacio-2); border-radius: var(--erp-radio-control); color: var(--erp-color-texto); font-size: var(--erp-texto-sm); text-decoration: none; overflow-wrap: anywhere; }
.navegacion-secciones-crm button { justify-content: space-between; gap: var(--erp-espacio-2); border: 0; background: transparent; font-weight: 600; text-align: start; cursor: pointer; }
.navegacion-secciones-crm__flecha { flex: none; width: .4rem; height: .4rem; margin-inline-end: .2rem; border: solid currentColor; border-width: 0 1.5px 1.5px 0; transform: rotate(45deg); }
.navegacion-secciones-crm button[aria-expanded="true"] .navegacion-secciones-crm__flecha { transform: rotate(225deg); }
.navegacion-secciones-crm ul { display: flex; flex-wrap: wrap; gap: var(--erp-espacio-1); margin: var(--erp-espacio-1) 0 0; padding: var(--erp-espacio-1) 0 0; list-style: none; border-block-start: var(--erp-borde-grosor) solid var(--erp-color-borde); }
.navegacion-secciones-crm button:is(:hover, [aria-expanded="true"], .categoria-activa), .navegacion-secciones-crm a:is(:hover, [aria-current="page"]) { color: var(--erp-color-primario); background: var(--erp-color-superficie-secundaria); }
.navegacion-secciones-crm a[aria-current="page"] { font-weight: 700; }
.navegacion-secciones-crm :is(a, button):focus-visible { outline: 2px solid var(--erp-color-borde-activo); outline-offset: -2px; }
@media (pointer: coarse) { .navegacion-secciones-crm :is(a, button) { min-height: 44px; } }
</style>
