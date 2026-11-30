<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import IconoBase from '@/compartido/componentes/iconografia/IconoBase.vue'
import { useFormatosRegionales } from '@/compartido/composables/useFormatosRegionales'

const propiedades = defineProps({ tarea: { type: Object, required: true } })
const { t, te } = useI18n({ useScope: 'global' })
const formatos = useFormatosRegionales()
const clavesPrioridad = Object.freeze(['baja', 'normal', 'alta', 'urgente'])
const clavePrioridad = computed(() => `panel.operaciones.prioridades.${String(propiedades.tarea.prioridad ?? '').toLowerCase()}`)
const prioridad = computed(() => te(clavePrioridad.value) && clavesPrioridad.includes(String(propiedades.tarea.prioridad).toLowerCase())
  ? t(clavePrioridad.value)
  : propiedades.tarea.prioridad)
const estado = computed(() => {
  if (propiedades.tarea.vencida === true) return t('panel.operaciones.tareas.vencida')
  if (propiedades.tarea.completada === true) return t('panel.operaciones.tareas.completada')
  if (propiedades.tarea.pendiente === true) return t('panel.operaciones.tareas.pendiente')
  return propiedades.tarea.estado || ''
})
const claveModulo = computed(() => `panel.operaciones.modulos.${propiedades.tarea.modulo}`)
const modulo = computed(() => te(claveModulo.value) ? t(claveModulo.value) : propiedades.tarea.modulo)
const fechaVencimiento = computed(() => {
  const valor = propiedades.tarea.fechaVencimiento
  if (!valor) return null
  return /^\d{4}-\d{2}-\d{2}$/.test(valor)
    ? formatos.formatearFecha(valor, 'short')
    : formatos.formatearFechaHora(valor)
})
</script>

<template>
  <li class="elemento-tarea" data-testid="elemento-tarea">
    <IconoBase :nombre="tarea.vencida ? 'estados.advertencia' : 'estados.pendiente'" :tamano="18" aria-hidden="true" />
    <div class="elemento-tarea__contenido">
      <component
        :is="tarea.destinoInternoAutorizado ? 'RouterLink' : 'span'"
        class="elemento-tarea__titulo"
        :to="tarea.destinoInternoAutorizado ? { name: tarea.destinoInternoAutorizado } : undefined"
      >{{ tarea.titulo }}</component>
      <p v-if="tarea.descripcion" class="elemento-tarea__descripcion">{{ tarea.descripcion }}</p>
      <p class="elemento-tarea__metadatos">
        <span>{{ modulo }}</span>
        <span v-if="prioridad">{{ t('panel.operaciones.prioridad') }}: {{ prioridad }}</span>
        <span v-if="estado">{{ estado }}</span>
        <span v-if="fechaVencimiento">{{ t('panel.operaciones.tareas.fechaVencimiento') }}: {{ fechaVencimiento }}</span>
        <span v-if="tarea.responsable">{{ tarea.responsable.nombre }}</span>
        <span v-if="tarea.referencia?.etiqueta">{{ tarea.referencia.etiqueta }}</span>
      </p>
    </div>
  </li>
</template>

<style scoped>
.elemento-tarea { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: start; gap: var(--erp-espacio-2); min-width: 0; padding-block: var(--erp-espacio-2); border-block-end: var(--erp-borde-grosor) solid var(--erp-color-borde); }
.elemento-tarea:last-child { border-block-end: 0; }
.elemento-tarea__contenido { display: grid; gap: var(--erp-espacio-1); min-width: 0; }
.elemento-tarea__titulo { color: var(--erp-color-texto); font-size: var(--erp-texto-sm); font-weight: 600; overflow-wrap: anywhere; }
a.elemento-tarea__titulo { text-decoration: underline; text-underline-offset: 0.15em; }
a.elemento-tarea__titulo:focus-visible { outline: 2px solid var(--erp-color-borde-activo); outline-offset: 2px; }
.elemento-tarea__descripcion, .elemento-tarea__metadatos { margin: 0; color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-xs); overflow-wrap: anywhere; }
.elemento-tarea__metadatos { display: flex; flex-wrap: wrap; gap: var(--erp-espacio-1) var(--erp-espacio-3); }
</style>
