<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import ContenedorPagina from '@/layouts/componentes/ContenedorPagina.vue'
import EncabezadoPagina from '@/compartido/componentes/estructura/EncabezadoPagina.vue'
import EstadoBase from '@/compartido/componentes/estados/EstadoBase.vue'
import EstadoVacio from '@/compartido/componentes/estados/EstadoVacio.vue'
import NavegacionContextual from '@/layouts/componentes/navegacion/NavegacionContextual.vue'
import NavegacionSeccionesCrm from './NavegacionSeccionesCrm.vue'
import { seccionCrmPorId } from '../configuraciones/crm.configuracion'

const propiedades = defineProps({ seccionId: { type: String, required: true } })
const { t } = useI18n({ useScope: 'global' })
const seccion = computed(() => seccionCrmPorId(propiedades.seccionId))
</script>

<template>
  <ContenedorPagina v-if="seccion" class="vista-seccion-crm">
    <NavegacionContextual>
      <template #navegacionSecundaria><NavegacionSeccionesCrm /></template>
    </NavegacionContextual>
    <EncabezadoPagina :titulo="t(`${seccion.clave}.titulo`)" :descripcion="t(`${seccion.clave}.descripcion`)" :icono="seccion.icono">
      <template #contenido-adicional><EstadoBase :etiqueta="t(`modulos.estadosImplementacion.${seccion.estadoImplementacion}`)" variante="neutro" icono="estados.pendiente" /></template>
    </EncabezadoPagina>
    <EstadoVacio :titulo="t('crm.disponibilidad.titulo')" :descripcion="t('crm.disponibilidad.descripcion')" icono="estados.informacion" />
  </ContenedorPagina>
</template>

<style scoped>
.vista-seccion-crm { padding-block-end: var(--erp-espacio-6); }
</style>
