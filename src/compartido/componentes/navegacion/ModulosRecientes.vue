<script setup>
import { useI18n } from 'vue-i18n'
import BotonBase from '../botones/BotonBase.vue'
import AccesosRapidos from './AccesosRapidos.vue'
import { useModulosRecientes } from '../../composables/useModulosRecientes'

const { t } = useI18n()
const { recientes, limpiarHistorial } = useModulosRecientes()
</script>

<template>
  <AccesosRapidos :modulos="recientes" :titulo="t('navegacion.modulosRecientes')">
    <template #acciones>
      <BotonBase :etiqueta="t('navegacion.limpiarHistorial')" apariencia="texto" @click="limpiarHistorial" />
    </template>
  </AccesosRapidos>
</template>
