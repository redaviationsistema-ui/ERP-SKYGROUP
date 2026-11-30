<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import IconoBase from '@/compartido/componentes/iconografia/IconoBase.vue'
import EsqueletoBase from '@/compartido/componentes/estados/EsqueletoBase.vue'
import EstadoBase from '@/compartido/componentes/estados/EstadoBase.vue'
import ValorIndicador from '../indicadores/ValorIndicador.vue'
import { indicadoresPorIdentificador } from '../../configuraciones/indicadores.configuracion'
import { useFormatosRegionales } from '@/compartido/composables/useFormatosRegionales'

const propiedades = defineProps({ resumen: { type: Object, required: true } })
const { t } = useI18n({ useScope: 'global' })
const formatos = useFormatosRegionales()
const icono = computed(() => `modulos.${propiedades.resumen.modulo.icono}`)
const actualizado = computed(() => propiedades.resumen.actualizadoEn
  ? formatos.formatearFechaHora(propiedades.resumen.actualizadoEn)
  : null)
const etiquetaEstado = computed(() => ({
  disponible: t('panel.resumenes.estados.disponible'),
  cargando: t('estados.cargando'),
  vacio: t('panel.resumenes.estados.vacio'),
  error: t('panel.resumenes.estados.error'),
  noDisponible: t('panel.resumenes.estados.noDisponible'),
  noAutorizado: t('panel.resumenes.estados.noAutorizado'),
})[propiedades.resumen.estado] || t('panel.resumenes.estados.noDisponible'))
const varianteEstado = computed(() => propiedades.resumen.estado === 'disponible' ? 'exito'
  : propiedades.resumen.estado === 'error' ? 'peligro'
    : propiedades.resumen.estado === 'cargando' ? 'informacion' : 'neutro')

function configuracionIndicador(indicador) {
  return indicadoresPorIdentificador[String(indicador.identificador)] ?? {
    claveTitulo: '',
    unidad: indicador.unidad,
  }
}
</script>

<template>
  <article class="tarjeta-resumen-modulo" :data-testid="`resumen-modulo-${resumen.identificador}`" :data-estado="resumen.estado">
    <header class="tarjeta-resumen-modulo__encabezado">
      <IconoBase :nombre="icono" :tamano="20" aria-hidden="true" />
      <h3>{{ resumen.modulo.titulo }}</h3>
      <EstadoBase :etiqueta="etiquetaEstado" :variante="varianteEstado" />
    </header>

    <EsqueletoBase v-if="resumen.estado === 'cargando'" tipo="texto" :filas="2" />
    <template v-else-if="resumen.estado === 'disponible'">
      <dl class="tarjeta-resumen-modulo__indicadores">
        <template v-for="indicador in resumen.indicadores" :key="String(indicador.identificador)">
          <dt>{{ t(configuracionIndicador(indicador).claveTitulo) }}</dt>
          <dd>
            <ValorIndicador
              :valor="indicador.valor"
              :tipo="indicador.tipo"
              :unidad="indicador.unidad || configuracionIndicador(indicador).unidad"
              :moneda="indicador.moneda"
              :convencion-porcentual="indicador.convencionPorcentual"
              :estado="indicador.disponibilidad"
            />
          </dd>
        </template>
      </dl>
      <div v-if="resumen.operacionesPendientes.length" class="tarjeta-resumen-modulo__pendientes">
        <strong>{{ t('panel.resumenes.operacionesPendientes') }} ({{ resumen.operacionesPendientes.length }})</strong>
        <ul>
          <li v-for="operacion in resumen.operacionesPendientes" :key="String(operacion.identificador)">
            {{ operacion.titulo }}
          </li>
        </ul>
      </div>
    </template>
    <p v-else class="tarjeta-resumen-modulo__mensaje" role="status">
      {{ resumen.estado === 'error' ? t('panel.resumenes.errorDescripcion') : t('panel.resumenes.noDisponibleDescripcion') }}
    </p>

    <p v-if="actualizado" class="tarjeta-resumen-modulo__actualizado">
      {{ t('panel.kpi.actualizadoEn') }} {{ actualizado }}
    </p>
    <RouterLink
      v-if="resumen.destinoInternoAutorizado"
      class="tarjeta-resumen-modulo__enlace"
      :to="{ name: resumen.destinoInternoAutorizado }"
    >
      {{ t('panel.resumenes.abrirModulo') }}
    </RouterLink>
  </article>
</template>

<style scoped>
.tarjeta-resumen-modulo { display: grid; align-content: start; gap: var(--erp-espacio-3); min-width: 0; padding: var(--erp-padding-contenedor); border: var(--erp-borde-grosor) solid var(--erp-color-borde); border-radius: var(--erp-radio-md); background: var(--erp-color-superficie); }
.tarjeta-resumen-modulo__encabezado { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: var(--erp-espacio-2); }
.tarjeta-resumen-modulo__encabezado h3 { min-width: 0; margin: 0; color: var(--erp-color-texto); font-size: var(--erp-texto-sm); overflow-wrap: anywhere; }
.tarjeta-resumen-modulo__encabezado :deep(.estado-base) { grid-column: 2; justify-self: start; }
.tarjeta-resumen-modulo__indicadores { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: baseline; gap: var(--erp-espacio-2); margin: 0; }
.tarjeta-resumen-modulo__indicadores dt { color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-xs); }
.tarjeta-resumen-modulo__indicadores dd { min-width: 0; margin: 0; text-align: end; }
.tarjeta-resumen-modulo__pendientes, .tarjeta-resumen-modulo__mensaje, .tarjeta-resumen-modulo__actualizado { margin: 0; color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-xs); overflow-wrap: anywhere; }
.tarjeta-resumen-modulo__pendientes ul { display: grid; gap: var(--erp-espacio-1); margin: var(--erp-espacio-1) 0 0; padding-inline-start: var(--erp-espacio-4); }
.tarjeta-resumen-modulo__enlace { width: fit-content; color: var(--erp-color-primario); font-size: var(--erp-texto-xs); text-decoration: underline; text-underline-offset: 0.16em; }
.tarjeta-resumen-modulo__enlace:focus-visible { outline: 2px solid var(--erp-color-borde-activo); outline-offset: 2px; }
</style>
