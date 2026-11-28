<script setup>
import { computed, ref, useId, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import Menu from 'primevue/menu'
import BotonIcono from '../botones/BotonIcono.vue'
import IconoBase from '../iconografia/IconoBase.vue'

const propiedades = defineProps({
  acciones: { type: Array, default: () => [] },
  deshabilitado: Boolean,
  etiqueta: String,
  icono: { type: String, default: 'opciones' },
})
const emitir = defineEmits(['seleccionar', 'abrir', 'cerrar'])
const { t } = useI18n()
const menu = ref()
const abierto = ref(false)
const identificador = useId()
const nombre = computed(() => propiedades.etiqueta || t('tabla.acciones'))
const modelo = computed(() => {
  const elementos = []
  for (const accion of propiedades.acciones) {
    if (accion.visible === false) continue
    if (accion.separador) {
      if (elementos.length && !elementos.at(-1).separator) elementos.push({ separator: true })
      continue
    }
    elementos.push({
      key: accion.id,
      label: accion.etiqueta,
      icono: accion.icono,
      variante: accion.variante,
      disabled: Boolean(accion.deshabilitado),
      command: () => {
        if (propiedades.deshabilitado || accion.deshabilitado || accion.visible === false) return
        emitir('seleccionar', accion.id)
      },
    })
  }
  if (elementos.at(-1)?.separator) elementos.pop()
  return elementos
})
const inactivo = computed(() => propiedades.deshabilitado || !modelo.value.length)

watch(inactivo, (valor) => { if (valor) menu.value?.hide() })

function cambiarVisibilidad(valor) {
  abierto.value = valor
  emitir(valor ? 'abrir' : 'cerrar')
}
</script>

<template>
  <BotonIcono
    :icono="icono"
    :etiqueta="nombre"
    :deshabilitado="inactivo"
    aria-haspopup="menu"
    :aria-expanded="abierto"
    :aria-controls="abierto ? identificador + '_list' : undefined"
    @click="menu.toggle($event)"
  />
  <Menu
    :id="identificador"
    ref="menu"
    :model="modelo"
    :aria-label="nombre"
    :pt="{ root: { class: 'menu-acciones' }, itemLink: { class: 'menu-acciones__opcion' } }"
    popup
    @show="cambiarVisibilidad(true)"
    @hide="cambiarVisibilidad(false)"
  >
    <template #item="{ item, label, props }">
      <a v-bind="props.action" data-pc-section="itemlink">
        <IconoBase v-if="item.icono" v-bind="props.icon" :nombre="item.icono" :tamano="16" />
        <span v-bind="props.label" :class="['menu-acciones__etiqueta', 'menu-acciones__etiqueta--' + item.variante]">{{ label }}</span>
      </a>
    </template>
  </Menu>
</template>

<style>
.menu-acciones { max-width: calc(100vw - 2 * var(--erp-espacio-3)); }
.menu-acciones__opcion { min-height: var(--erp-altura-elemento-menu); }
.menu-acciones__etiqueta { overflow-wrap: anywhere; }
.menu-acciones__etiqueta--peligro { color: var(--erp-color-error); }
.menu-acciones__etiqueta--advertencia { color: var(--erp-color-advertencia); }
.menu-acciones__etiqueta--informacion { color: var(--erp-color-informacion); }
.menu-acciones__etiqueta--primario { color: var(--erp-color-primario); }
@media (pointer: coarse) {
  .menu-acciones__opcion { min-height: max(44px, var(--erp-altura-elemento-menu)); }
}
</style>
