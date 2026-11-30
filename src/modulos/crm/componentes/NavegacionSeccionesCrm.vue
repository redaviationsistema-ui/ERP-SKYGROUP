<script setup>
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { GRUPOS_CRM, SECCIONES_CRM } from '../configuraciones/crm.configuracion'

const rutaActual = useRoute()
const { t } = useI18n({ useScope: 'global' })
const grupos = computed(() => GRUPOS_CRM.map((grupo) => ({
  ...grupo,
  titulo: t(grupo.clave),
  secciones: SECCIONES_CRM
    .filter((seccion) => seccion.grupo === grupo.id)
    .sort((a, b) => a.orden - b.orden)
    .map((seccion) => ({ ...seccion, titulo: t(`${seccion.clave}.titulo`) })),
})))
</script>

<template>
  <nav class="navegacion-secciones-crm" :aria-label="t('crm.navegacion')">
    <section v-for="grupo in grupos" :key="grupo.id" class="navegacion-secciones-crm__grupo">
      <h2>{{ grupo.titulo }}</h2>
      <ul>
        <li v-for="seccion in grupo.secciones" :key="seccion.id">
          <RouterLink
            :to="{ name: seccion.nombreRuta }"
            :aria-current="rutaActual.name === seccion.nombreRuta ? 'page' : undefined"
          >
            {{ seccion.titulo }}
          </RouterLink>
        </li>
      </ul>
    </section>
  </nav>
</template>

<style scoped>
.navegacion-secciones-crm { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 13rem), 1fr)); gap: var(--erp-espacio-3); }
.navegacion-secciones-crm__grupo { min-width: 0; }
.navegacion-secciones-crm h2 { margin: 0 0 var(--erp-espacio-2); color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-xs); font-weight: 700; text-transform: uppercase; }
.navegacion-secciones-crm ul { display: flex; flex-wrap: wrap; gap: var(--erp-espacio-1); margin: 0; padding: 0; list-style: none; }
.navegacion-secciones-crm a { display: inline-flex; min-height: 2.25rem; align-items: center; padding: var(--erp-espacio-1) var(--erp-espacio-2); border-radius: var(--erp-radio-control); color: var(--erp-color-primario); text-decoration: none; }
.navegacion-secciones-crm a:hover, .navegacion-secciones-crm a[aria-current="page"] { background: var(--erp-color-superficie-secundaria); }
.navegacion-secciones-crm a:focus-visible { outline: 2px solid var(--erp-color-borde-activo); outline-offset: 2px; }
</style>
