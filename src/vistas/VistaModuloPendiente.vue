<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import ContenedorPagina from '@/layouts/componentes/ContenedorPagina.vue'
import EstadoBase from '@/compartido/componentes/estados/EstadoBase.vue'
import EncabezadoPagina from '@/compartido/componentes/estructura/EncabezadoPagina.vue'
import TarjetaBase from '@/compartido/componentes/tarjetas/TarjetaBase.vue'
import { useModulos } from '@/compartido/composables/useModulos'

const propiedades = defineProps({
  moduloId: { type: String, required: true },
})
const { t } = useI18n({ useScope: 'global' })
const { modulos } = useModulos()
const modulo = computed(() => modulos.value.find(({ id }) => id === propiedades.moduloId))
</script>

<template>
  <ContenedorPagina v-if="modulo" ancho-maximo="1100px" :data-modulo-id="modulo.id">
    <EncabezadoPagina aeronautico :titulo="modulo.titulo" :icono="modulo.icono">
      <template #navegacion>
        <p class="grupo-modulo">{{ modulo.tituloGrupo }}</p>
      </template>
      <template #acciones>
        <EstadoBase :etiqueta="modulo.tituloEstado" variante="advertencia" icono="pendiente" />
      </template>
    </EncabezadoPagina>
    <TarjetaBase class="panel-modulo-pendiente">
      <p>{{ t('modulos.funcionalidadPendiente') }}</p>
      <template #pie>
        <RouterLink class="enlace-regreso" :to="{ name: 'inicio' }">
          {{ t('navegacion.regresarInicio') }}
        </RouterLink>
      </template>
    </TarjetaBase>
  </ContenedorPagina>
</template>

<style scoped>
.grupo-modulo { margin: 0; color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-sm); }
.panel-modulo-pendiente { width: 100%; }
.panel-modulo-pendiente > p { margin: 0; color: var(--erp-color-texto-secundario); }
.enlace-regreso { display: inline-flex; min-height: var(--erp-altura-boton); align-items: center; padding: var(--erp-celda-padding-vertical) var(--erp-celda-padding-horizontal); border-radius: var(--erp-radio-md); color: var(--erp-color-texto-sobre-primario); background: var(--erp-color-primario); text-decoration: none; }
.enlace-regreso:focus-visible { outline: 2px solid var(--erp-color-borde-activo); outline-offset: 2px; }
@media (pointer: coarse) { .enlace-regreso { min-height: max(var(--erp-altura-boton), 44px); } }
</style>
