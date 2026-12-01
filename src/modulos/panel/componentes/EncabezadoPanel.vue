<script setup>
import { computed, useSlots } from 'vue'
import { useI18n } from 'vue-i18n'
import Breadcrumbs from '@/layouts/componentes/navegacion/Breadcrumbs.vue'
import IconoBase from '@/compartido/componentes/iconografia/IconoBase.vue'
import FondoAeronautico from '@/modulos/autenticacion/componentes/FondoAeronautico.vue'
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
  <header class="encabezado-panel">
    <div class="encabezado-panel__cabecera">
      <FondoAeronautico panel />
      <svg class="encabezado-panel__ornamento" viewBox="0 0 520 150" aria-hidden="true">
        <defs>
          <linearGradient id="trazo-cabecera-panel">
            <stop stop-color="var(--erp-corporativo-dorado-oscuro)" stop-opacity="0" />
            <stop offset=".55" stop-color="var(--erp-corporativo-dorado-brillante)" stop-opacity=".8" />
            <stop offset="1" stop-color="var(--erp-corporativo-dorado)" stop-opacity=".35" />
          </linearGradient>
        </defs>
        <g fill="none" stroke="url(#trazo-cabecera-panel)">
          <path d="M0 149C184 124 300 25 520 22M91 152C234 127 391 51 520 53M163 159C311 130 395 76 520 82" />
          <path d="m322 90 40-16-14-37 13-5 34 29 48-17c11-4 18-3 22 2 2 4-2 9-12 13l-45 21-1 35-13 6-16-29-37 14-13-5-13 3-6-7z" stroke-width="1.15" />
        </g>
      </svg>
      <Breadcrumbs />
      <div class="encabezado-panel__principal">
        <div class="encabezado-panel__identidad">
          <span class="encabezado-panel__icono"><IconoBase nombre="panel" :tamano="25" /></span>
          <div><h1 class="erp-subrayado">{{ t('modulos.panel') }}</h1><p>{{ t('panel.descripcion') }}</p></div>
        </div>
        <div class="encabezado-panel__acciones">
          <BotonBase
            v-if="puedePersonalizar"
            :etiqueta="t('panel.personalizacion.abrir')"
            icono="modulos.configuracion"
            apariencia="contorno"
            data-testid="abrir-personalizacion-panel"
            @click="emitir('personalizar')"
          />
          <slot v-if="espacios.acciones" name="acciones" />
        </div>
      </div>
    </div>
    <div class="encabezado-panel__contexto" data-movimiento="scale-in" data-testid="contexto-panel">
      <div v-if="empresaActiva" class="encabezado-panel__dato">
        <IconoBase nombre="modulos.activos" :tamano="20" />
        <span class="encabezado-panel__texto"><small>{{ t('panel.contexto.empresa') }}</small><strong>{{ empresaActiva.nombre || empresaActiva.razonSocial || empresaActiva.codigo }}</strong></span>
        <EstadoBase :etiqueta="t('panel.contexto.confirmado')" variante="exito" icono="estados.correcto" />
      </div>
      <p v-else>{{ t('panel.contexto.noDisponible') }}</p>
      <div v-if="sucursalActiva" class="encabezado-panel__dato">
        <IconoBase nombre="modulos.proyectos" :tamano="20" />
        <span class="encabezado-panel__texto"><small>{{ t('panel.contexto.sucursal') }}</small><strong>{{ sucursalActiva.nombre || sucursalActiva.codigo }}</strong></span>
      </div>
    </div>
    <div v-if="$slots.filtros" class="encabezado-panel__filtros">
      <slot name="filtros" />
      <p v-if="fechaActualizacion" class="encabezado-panel__actualizacion">
        {{ t('panel.actualizadoEn') }}
        <time :datetime="fechaActualizacion.fecha.toISOString()">{{ fechaActualizacion.texto }}</time>
      </p>
    </div>
  </header>
</template>

<style scoped>
.encabezado-panel { display: grid; gap: .65rem; min-width: 0; }
.encabezado-panel__cabecera {
  --acceso-marino: var(--erp-corporativo-azul-medianoche);
  --acceso-azul: var(--erp-corporativo-azul-marino);
  --acceso-acero: var(--erp-corporativo-azul-acero);
  --acceso-dorado: var(--erp-corporativo-dorado);
  position: relative;
  isolation: isolate;
  display: grid;
  align-content: center;
  gap: .6rem;
  min-height: 8.5rem;
  padding: .9rem clamp(.85rem, 2vw, 1.5rem);
  border: 1px solid var(--erp-corporativo-dorado-oscuro);
  border-radius: 1rem;
  color: var(--erp-corporativo-blanco);
  overflow: hidden;
}
.encabezado-panel__ornamento { position: absolute; inset: auto 0 0 auto; inline-size: min(53%, 34rem); pointer-events: none; z-index: -1; }
.encabezado-panel__cabecera :deep(.breadcrumbs),
.encabezado-panel__cabecera :deep(.breadcrumbs a),
.encabezado-panel__cabecera :deep(.breadcrumbs [aria-current]),
.encabezado-panel__cabecera :deep(.breadcrumbs__separador) { color: var(--erp-corporativo-plata); }
.encabezado-panel__principal, .encabezado-panel__identidad, .encabezado-panel__acciones { display: flex; align-items: center; gap: .75rem; min-width: 0; }
.encabezado-panel__principal { justify-content: space-between; flex-wrap: wrap; }
.encabezado-panel__acciones { flex-wrap: wrap; }
.encabezado-panel__icono {
  flex: none;
  display: grid;
  place-items: center;
  inline-size: 3rem;
  block-size: 3rem;
  border: 1px solid var(--erp-corporativo-dorado-oscuro);
  border-radius: .75rem;
  background: var(--erp-corporativo-azul-acero);
  color: var(--erp-corporativo-dorado-claro);
}
.encabezado-panel h1 { margin: 0; color: inherit; font-size: clamp(1.6rem, 3vw, 2.125rem); line-height: 1.12; letter-spacing: -.035em; }
.encabezado-panel p { margin: 0; }
.encabezado-panel__identidad p { margin-block-start: .35rem; color: var(--erp-corporativo-plata); font-size: var(--erp-texto-sm); }
.encabezado-panel__contexto {
  display: flex;
  flex-wrap: wrap;
  gap: .55rem 1.5rem;
  align-items: center;
  padding: .62rem .9rem;
  border: 1px solid #355471;
  border-radius: .75rem;
  color: var(--erp-corporativo-blanco);
  background: linear-gradient(100deg, var(--erp-corporativo-azul-marino), var(--erp-corporativo-azul-acero));
}
.encabezado-panel__dato { display: flex; flex-wrap: wrap; align-items: center; gap: .45rem .65rem; min-width: 0; }
.encabezado-panel__dato > .encabezado-panel__texto { display: grid; min-width: 0; }
.encabezado-panel__dato small { color: var(--erp-corporativo-plata); font-size: var(--erp-texto-xs); }
.encabezado-panel__dato strong { overflow-wrap: anywhere; font-size: var(--erp-texto-sm); }
.encabezado-panel__dato > :deep(.estado-base) { border: 1px solid var(--erp-corporativo-dorado-oscuro); background: transparent; color: var(--erp-corporativo-dorado-brillante); }
.encabezado-panel__filtros { display: grid; gap: .4rem; padding: .85rem; border: 1px solid var(--erp-entorno-borde); border-radius: .9rem; background: var(--erp-entorno-superficie); box-shadow: var(--erp-entorno-sombra); }
.encabezado-panel__actualizacion { color: var(--erp-entorno-secundario); font-size: var(--erp-texto-xs); }
</style>
