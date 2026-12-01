<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import BotonIcono from '@/compartido/componentes/botones/BotonIcono.vue'
import { useMenuLateral } from '@/compartido/composables/useMenuLateral'

const propiedades = defineProps({ movil: Boolean })
const { t } = useI18n()
const { menuMovilAbierto, menuLateralColapsado, alternarMenuMovil, alternarMenuLateral } = useMenuLateral()

const expandido = computed(() => propiedades.movil ? menuMovilAbierto.value : !menuLateralColapsado.value)
const etiqueta = computed(() => propiedades.movil
  ? t(expandido.value ? 'navegacion.cerrarMenu' : 'navegacion.abrirMenu')
  : t(expandido.value ? 'navegacion.colapsarMenu' : 'navegacion.expandirMenu'))
const icono = computed(() => propiedades.movil
  ? (expandido.value ? 'cerrar' : 'menu')
  : (expandido.value ? 'regresar' : 'siguiente'))

function alternar(evento) {
  if (propiedades.movil) {
    evento.currentTarget.focus()
    alternarMenuMovil()
  } else {
    alternarMenuLateral()
  }
}
</script>

<template>
  <BotonIcono
    class="control-menu"
    :icono="icono"
    :etiqueta="etiqueta"
    :aria-expanded="expandido"
    :aria-controls="movil ? (expandido ? 'navegacion-movil' : undefined) : 'navegacion-escritorio'"
    :aria-haspopup="movil ? 'dialog' : undefined"
    @click="alternar"
  />
</template>
