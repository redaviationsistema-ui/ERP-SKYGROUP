<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import IconoBase from '@/compartido/componentes/iconografia/IconoBase.vue'
import { useFormatosRegionales } from '@/compartido/composables/useFormatosRegionales'

const propiedades = defineProps({ alerta: { type: Object, required: true } })
const { t, te } = useI18n({ useScope: 'global' })
const formatos = useFormatosRegionales()
const presentaciones = Object.freeze({
  informativa: { clave: 'informativa', icono: 'estados.informacion' },
  advertencia: { clave: 'advertencia', icono: 'estados.advertencia' },
  critica: { clave: 'critica', icono: 'estados.error' },
})
const presentacion = computed(() => presentaciones[propiedades.alerta.severidad])
const claveModulo = computed(() => `panel.operaciones.modulos.${propiedades.alerta.modulo}`)
const modulo = computed(() => te(claveModulo.value) ? t(claveModulo.value) : propiedades.alerta.modulo)
const severidad = computed(() => t(`panel.operaciones.severidades.${presentacion.value.clave}`))
const fecha = computed(() => formatos.formatearFechaHora(propiedades.alerta.fechaGeneracion))
</script>

<template>
  <li class="elemento-alerta" :class="`elemento-alerta--${alerta.severidad}`" data-testid="elemento-alerta">
    <IconoBase :nombre="presentacion.icono" :tamano="18" aria-hidden="true" />
    <div class="elemento-alerta__contenido">
      <component
        :is="alerta.destinoInternoAutorizado ? 'RouterLink' : 'span'"
        class="elemento-alerta__titulo"
        :to="alerta.destinoInternoAutorizado ? { name: alerta.destinoInternoAutorizado } : undefined"
      >{{ alerta.titulo }}</component>
      <p v-if="alerta.descripcion" class="elemento-alerta__descripcion">{{ alerta.descripcion }}</p>
      <p class="elemento-alerta__metadatos">
        <strong>{{ severidad }}</strong>
        <span>{{ modulo }}</span>
        <span>{{ alerta.estado }}</span>
        <span v-if="alerta.referencia?.etiqueta">{{ alerta.referencia.etiqueta }}</span>
      </p>
      <time class="elemento-alerta__fecha" :datetime="alerta.fechaGeneracion">{{ fecha }}</time>
    </div>
  </li>
</template>

<style scoped>
.elemento-alerta { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: start; gap: var(--erp-espacio-2); min-width: 0; padding: var(--erp-espacio-2); border-inline-start: 3px solid var(--erp-color-informacion); background: var(--erp-color-superficie-secundaria); }
.elemento-alerta--advertencia { border-inline-start-color: var(--erp-color-advertencia); }
.elemento-alerta--critica { border-inline-start-color: var(--erp-color-error); }
.elemento-alerta__contenido { display: grid; gap: var(--erp-espacio-1); min-width: 0; }
.elemento-alerta__titulo { color: var(--erp-color-texto); font-size: var(--erp-texto-sm); font-weight: 600; overflow-wrap: anywhere; }
a.elemento-alerta__titulo { text-decoration: underline; text-underline-offset: 0.15em; }
a.elemento-alerta__titulo:focus-visible { outline: 2px solid var(--erp-color-borde-activo); outline-offset: 2px; }
.elemento-alerta__descripcion, .elemento-alerta__metadatos, .elemento-alerta__fecha { margin: 0; color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-xs); overflow-wrap: anywhere; }
.elemento-alerta__metadatos { display: flex; flex-wrap: wrap; gap: var(--erp-espacio-1) var(--erp-espacio-3); }
.elemento-alerta__metadatos strong { color: var(--erp-color-texto); }
</style>
