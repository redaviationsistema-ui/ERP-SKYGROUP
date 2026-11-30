<script setup>
import { computed, useSlots } from 'vue'
import { useI18n } from 'vue-i18n'
import EncabezadoPagina from '@/compartido/componentes/estructura/EncabezadoPagina.vue'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import EstadoBase from '@/compartido/componentes/estados/EstadoBase.vue'
import { useContextoEmpresarial } from '@/compartido/composables/useContextoEmpresarial'

const propiedades = defineProps({
  actualizadoEn: { type: [Date, String, Number], default: null },
  puedePersonalizar: { type: Boolean, default: false },
})
const emitir = defineEmits(['personalizar'])

const espacios = useSlots()
const { locale, t } = useI18n({ useScope: 'global' })
const contexto = useContextoEmpresarial()
const contextoConfirmado = computed(() => contexto.existeContextoConfirmado.value
  ? contexto.contextoConfirmado.value
  : null)
const empresaActiva = computed(() => contextoConfirmado.value ? contexto.empresaActiva.value : null)
const sucursalActiva = computed(() => contextoConfirmado.value ? contexto.sucursalActiva.value : null)
const fechaActualizacion = computed(() => {
  if (propiedades.actualizadoEn === null || propiedades.actualizadoEn === undefined) return null
  const fecha = propiedades.actualizadoEn instanceof Date
    ? propiedades.actualizadoEn
    : new Date(propiedades.actualizadoEn)
  if (Number.isNaN(fecha.getTime())) return null
  return {
    fecha,
    texto: new Intl.DateTimeFormat(locale.value, { dateStyle: 'short', timeStyle: 'short' }).format(fecha),
  }
})
</script>

<template>
  <EncabezadoPagina
    :titulo="t('modulos.panel')"
    :descripcion="t('panel.descripcion')"
    icono="panel"
  >
    <template #acciones>
      <BotonBase
        v-if="puedePersonalizar"
        :etiqueta="t('panel.personalizacion.abrir')"
        icono="modulos.configuracion"
        apariencia="contorno"
        data-testid="abrir-personalizacion-panel"
        @click="emitir('personalizar')"
      />
      <slot v-if="espacios.acciones" name="acciones" />
    </template>
    <template #contenido-adicional>
      <div class="encabezado-panel__contexto" data-testid="contexto-panel">
        <div v-if="empresaActiva" class="encabezado-panel__empresa">
          <span>{{ t('panel.contexto.empresa') }}</span>
          <strong>{{ empresaActiva.nombre || empresaActiva.razonSocial || empresaActiva.codigo }}</strong>
          <EstadoBase :etiqueta="t('panel.contexto.confirmado')" variante="exito" icono="estados.correcto" />
        </div>
        <p v-else class="encabezado-panel__sin-contexto">{{ t('panel.contexto.noDisponible') }}</p>
        <div v-if="sucursalActiva" class="encabezado-panel__sucursal">
          <span>{{ t('panel.contexto.sucursal') }}</span>
          <strong>{{ sucursalActiva.nombre || sucursalActiva.codigo }}</strong>
        </div>
        <slot name="filtros" />
        <p v-if="fechaActualizacion" class="encabezado-panel__actualizacion">
          {{ t('panel.actualizadoEn') }}
          <time :datetime="fechaActualizacion.fecha.toISOString()">{{ fechaActualizacion.texto }}</time>
        </p>
      </div>
    </template>
  </EncabezadoPagina>
</template>

<style scoped>
.encabezado-panel__contexto { display: flex; min-width: 0; flex-wrap: wrap; align-items: center; gap: var(--erp-espacio-3); padding-block-start: var(--erp-espacio-2); border-block-start: var(--erp-borde-grosor) solid var(--erp-color-borde); }
.encabezado-panel__empresa, .encabezado-panel__sucursal { display: inline-flex; min-width: 0; flex-wrap: wrap; align-items: center; gap: var(--erp-espacio-2); }
.encabezado-panel__empresa > span, .encabezado-panel__sucursal > span, .encabezado-panel__actualizacion { color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-xs); }
.encabezado-panel__empresa strong, .encabezado-panel__sucursal strong { overflow-wrap: anywhere; font-size: var(--erp-texto-sm); }
.encabezado-panel__sin-contexto, .encabezado-panel__actualizacion { margin: 0; }
</style>
