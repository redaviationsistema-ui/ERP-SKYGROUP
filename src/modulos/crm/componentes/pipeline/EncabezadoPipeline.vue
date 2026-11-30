<script setup>
import { useI18n } from 'vue-i18n'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'

defineProps({ cargando: Boolean, deshabilitado: Boolean })
const emitir = defineEmits(['actualizar'])
const { t } = useI18n({ useScope: 'global' })
</script>

<template>
  <header class="encabezado-pipeline">
    <div><h1>{{ t('crm.pipeline.titulo') }}</h1><p>{{ t('crm.pipeline.descripcion') }}</p></div>
    <div class="encabezado-pipeline__acciones">
      <RouterLink :to="{ name: 'crm-oportunidades' }">{{ t('crm.oportunidades.abrirListado') }}</RouterLink>
      <BotonBase :etiqueta="t('acciones.actualizar')" icono="actualizar" variante="secundario" :deshabilitado="deshabilitado || cargando" @click="emitir('actualizar')" />
    </div>
  </header>
</template>

<style scoped>
.encabezado-pipeline { display: flex; flex-wrap: wrap; justify-content: space-between; gap: var(--erp-espacio-3); align-items: center; }
.encabezado-pipeline h1, .encabezado-pipeline p { margin: 0; }
.encabezado-pipeline p { margin-top: var(--erp-espacio-1); color: var(--erp-color-texto-secundario); }
.encabezado-pipeline__acciones { display: flex; flex-wrap: wrap; align-items: center; gap: var(--erp-espacio-2); }
</style>
