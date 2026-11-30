<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import IconoBase from '@/compartido/componentes/iconografia/IconoBase.vue'
import { useFormatosRegionales } from '@/compartido/composables/useFormatosRegionales'

const propiedades = defineProps({ actividad: { type: Object, required: true } })
const { t, te } = useI18n({ useScope: 'global' })
const formatos = useFormatosRegionales()
const iconosTipo = Object.freeze({
  creacion: 'acciones.nuevo',
  actualizacion: 'acciones.editar',
  eliminacion: 'acciones.eliminar',
  aprobacion: 'acciones.confirmar',
  comentario: 'acciones.consultar',
  completado: 'estados.correcto',
})
const icono = computed(() => iconosTipo[propiedades.actividad.tipo] || 'estados.informacion')
const claveModulo = computed(() => `panel.operaciones.modulos.${propiedades.actividad.modulo}`)
const modulo = computed(() => te(claveModulo.value) ? t(claveModulo.value) : propiedades.actividad.modulo)
const fecha = computed(() => formatos.formatearFechaHora(propiedades.actividad.fechaHora))
const claveTipo = computed(() => `panel.operaciones.tiposActividad.${propiedades.actividad.tipo}`)
const tipoPresentable = computed(() => te(claveTipo.value) ? t(claveTipo.value) : propiedades.actividad.tipo)
</script>

<template>
  <li class="elemento-actividad" data-testid="elemento-actividad">
    <IconoBase :nombre="icono" :tamano="18" class="elemento-actividad__icono" aria-hidden="true" />
    <div class="elemento-actividad__contenido">
      <component
        :is="actividad.destinoInternoAutorizado ? 'RouterLink' : 'span'"
        class="elemento-actividad__titulo"
        :to="actividad.destinoInternoAutorizado ? { name: actividad.destinoInternoAutorizado } : undefined"
      >
        {{ actividad.titulo }}
      </component>
      <p v-if="actividad.descripcion" class="elemento-actividad__descripcion">{{ actividad.descripcion }}</p>
      <p class="elemento-actividad__metadatos">
        <span>{{ modulo }}</span>
        <span>{{ tipoPresentable }}</span>
        <span v-if="actividad.referencia?.etiqueta">{{ actividad.referencia.etiqueta }}</span>
        <span v-if="actividad.responsable">{{ actividad.responsable.nombre }}</span>
      </p>
      <time class="elemento-actividad__fecha" :datetime="actividad.fechaHora">{{ fecha }}</time>
    </div>
  </li>
</template>

<style scoped>
.elemento-actividad { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: start; gap: var(--erp-espacio-2); min-width: 0; padding-block: var(--erp-espacio-2); border-block-end: var(--erp-borde-grosor) solid var(--erp-color-borde); }
.elemento-actividad:last-child { border-block-end: 0; }
.elemento-actividad__icono { margin-block-start: 0.15rem; color: var(--erp-color-informacion); }
.elemento-actividad__contenido { display: grid; gap: var(--erp-espacio-1); min-width: 0; }
.elemento-actividad__titulo { color: var(--erp-color-texto); font-size: var(--erp-texto-sm); font-weight: 600; overflow-wrap: anywhere; }
a.elemento-actividad__titulo { text-decoration: underline; text-underline-offset: 0.15em; }
a.elemento-actividad__titulo:focus-visible { outline: 2px solid var(--erp-color-borde-activo); outline-offset: 2px; }
.elemento-actividad__descripcion, .elemento-actividad__metadatos { margin: 0; color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-xs); overflow-wrap: anywhere; }
.elemento-actividad__metadatos { display: flex; flex-wrap: wrap; gap: var(--erp-espacio-1) var(--erp-espacio-3); }
.elemento-actividad__fecha { color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-xs); }
</style>
