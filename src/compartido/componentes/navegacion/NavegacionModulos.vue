<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import IconoBase from '@/compartido/componentes/iconografia/IconoBase.vue'
import { useModulos } from '@/compartido/composables/useModulos'

const { t } = useI18n({ useScope: 'global' })
const { grupos, modulosNavegables } = useModulos()

const gruposNavegables = computed(() => grupos.value
  .map((grupo) => ({
    ...grupo,
    modulos: modulosNavegables.value.filter((modulo) => modulo.grupo === grupo.id),
  }))
  .filter((grupo) => grupo.modulos.length > 0))
</script>

<template>
  <nav
    data-testid="navegacion-modulos"
    :aria-label="t('navegacion.modulosEmpresariales')"
    class="navegacion-modulos"
  >
    <section v-for="grupo in gruposNavegables" :key="grupo.id" class="grupo-modulos">
      <h3>{{ grupo.titulo }}</h3>
      <ul class="lista-modulos">
        <li v-for="modulo in grupo.modulos" :key="modulo.id">
          <RouterLink
            :to="{ name: modulo.id }"
            custom
            v-slot="{ href, navigate, isExactActive }"
          >
            <a
              :href="href"
              :aria-current="isExactActive ? 'page' : undefined"
              :class="['enlace-modulo', { 'enlace-modulo-activo': isExactActive }]"
              :data-modulo-id="modulo.id"
              @click="navigate"
            >
              <IconoBase :nombre="modulo.icono" :tamano="20" />
              <span class="enlace-modulo__contenido">
                <span class="enlace-modulo__titulo">{{ modulo.titulo }}</span>
                <span class="enlace-modulo__estado">{{ modulo.tituloEstado }}</span>
              </span>
            </a>
          </RouterLink>
        </li>
      </ul>
    </section>
  </nav>
</template>

<style scoped>
.navegacion-modulos { display: grid; gap: var(--erp-espacio-5); }
.grupo-modulos { display: grid; gap: var(--erp-espacio-2); }
.grupo-modulos h3 { margin: 0; color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-sm); }
.lista-modulos { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr)); gap: var(--erp-espacio-2); margin: 0; padding: 0; list-style: none; }
.enlace-modulo { display: flex; min-width: 0; min-height: var(--erp-altura-elemento-menu); align-items: center; gap: var(--erp-espacio-3); padding: var(--erp-espacio-3); border: var(--erp-borde-grosor) solid var(--erp-color-borde); border-radius: var(--erp-radio-md); color: var(--erp-color-texto); background: var(--erp-color-superficie-secundaria); text-decoration: none; }
.enlace-modulo:hover, .enlace-modulo:focus-visible { border-color: var(--erp-color-borde-activo); outline: none; }
.enlace-modulo-activo { border-color: var(--erp-color-borde-activo); background: var(--erp-color-superficie); box-shadow: 0 0 0 1px var(--erp-color-borde-activo); }
.enlace-modulo__contenido { display: grid; min-width: 0; gap: var(--erp-espacio-1); }
.enlace-modulo__titulo { font-weight: 600; }
.enlace-modulo__estado { color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-xs); }
</style>
