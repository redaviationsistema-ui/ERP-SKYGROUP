<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import IconoBase from '@/compartido/componentes/iconografia/IconoBase.vue'
import ControlPermiso from '@/compartido/componentes/seguridad/ControlPermiso.vue'
import EstadoBase from '@/compartido/componentes/estados/EstadoBase.vue'
import EstadoError from '@/compartido/componentes/estados/EstadoError.vue'
import EstadoVacio from '@/compartido/componentes/estados/EstadoVacio.vue'
import EsqueletoBase from '@/compartido/componentes/estados/EsqueletoBase.vue'
import TarjetaBase from '@/compartido/componentes/tarjetas/TarjetaBase.vue'

const propiedades = defineProps({
  compacto: Boolean,
  titulo: { type: String, required: true },
  descripcion: { type: String, default: '' },
  icono: { type: String, default: '' },
  estado: {
    type: String,
    default: 'noDisponible',
    validator: (valor) => ['disponible', 'cargando', 'vacio', 'error', 'noDisponible', 'noAutorizado'].includes(valor),
  },
  error: { type: Object, default: null },
  requisitosAutorizacion: { type: Object, default: null },
  tituloNoDisponible: { type: String, default: '' },
  descripcionNoDisponible: { type: String, default: '' },
  indicadorDisponible: { type: Boolean, default: false },
  estadoIndicador: { type: String, default: 'pendiente' },
  identificadorWidget: { type: String, default: null },
  tipoWidget: { type: String, default: null },
  identificadorKpi: { type: String, default: null },
})

const { t } = useI18n({ useScope: 'global' })
const requisitos = computed(() => propiedades.requisitosAutorizacion || {})
const errorPresentacion = computed(() => propiedades.error || {
  claveMensaje: 'errores.api.inesperado',
  cancelado: false,
})
const estadoEtiqueta = computed(() => {
  if (propiedades.estado === 'disponible') return t('estados.disponible')
  if (propiedades.estado === 'cargando') return t('estados.cargando')
  if (propiedades.estado === 'error') return t('notificaciones.error')
  if (propiedades.estado === 'noAutorizado') return t('panel.estados.noAutorizado')
  return t('estados.noDisponible')
})
const varianteEstado = computed(() => propiedades.estado === 'error' ? 'peligro'
  : propiedades.estado === 'disponible' ? 'exito'
    : propiedades.estado === 'cargando' ? 'informacion' : 'neutro')
</script>

<template>
  <ControlPermiso
    :permiso="requisitos.permiso || ''"
    :permisos="requisitos.permisos || []"
    :roles="requisitos.roles || []"
    :modo="requisitos.modo || 'todos'"
    :alcance-empresarial="requisitos.alcanceEmpresarial"
    :requiere-contexto-empresarial="requisitos.requiereContextoEmpresarial || false"
    :empresa-id="requisitos.empresaId"
    :sucursal-id="requisitos.sucursalId"
  >
    <TarjetaBase
      :titulo="titulo"
      :subtitulo="compacto && (estado === 'noDisponible' || identificadorKpi) ? '' : descripcion"
      :icono="icono"
      :aria-busy="estado === 'cargando'"
      class="widget-panel"
      data-testid="widget-panel"
      :data-widget="identificadorWidget || undefined"
      :data-tipo="tipoWidget || undefined"
      :data-tarjeta-kpi="identificadorKpi || undefined"
      :data-indicador-disponible="indicadorDisponible"
      :data-indicador-estado="estadoIndicador"
    >
      <template #acciones><slot name="acciones" /></template>
      <div class="widget-panel__contenido">
        <div v-if="estado !== 'disponible' && estado !== 'vacio' && !(compacto && estado === 'noDisponible')" class="widget-panel__estado">
          <EstadoBase :etiqueta="estadoEtiqueta" :variante="varianteEstado" />
        </div>
        <div v-if="estado === 'cargando'" class="widget-panel__cargando" role="status" aria-live="polite">
          <span class="widget-panel__solo-lectura">{{ t('estados.cargando') }}</span>
          <EsqueletoBase tipo="texto" :filas="2" />
        </div>
        <EstadoError
          v-else-if="estado === 'error'"
          :error="errorPresentacion"
          :titulo="t('panel.estados.error')"
          :mensaje="error ? undefined : t('panel.estados.errorDescripcion')"
        />
        <div v-else-if="compacto && estado === 'noDisponible'" class="widget-panel__no-disponible">
          <span v-if="identificadorKpi" class="widget-panel__sin-valor" aria-hidden="true">—</span>
          <span><IconoBase nombre="estados.informacion" :tamano="15" />{{ identificadorKpi ? estadoEtiqueta : t('panel.estados.noDisponible') }}</span>
          <small v-if="!identificadorKpi">{{ t('panel.estados.integracionPendiente') }}</small>
        </div>
        <EstadoVacio
          v-else-if="estado === 'noDisponible'"
          :titulo="tituloNoDisponible || t('panel.estados.noDisponible')"
          :descripcion="descripcionNoDisponible || t('panel.estados.noDisponibleDescripcion')"
          icono="estados.pendiente"
        />
        <EstadoVacio
          v-else-if="estado === 'noAutorizado'"
          :titulo="t('panel.estados.noAutorizado')"
          :descripcion="t('panel.estados.noAutorizadoDescripcion')"
          icono="estados.restringido"
        />
        <EstadoVacio
          v-else-if="estado === 'vacio'"
          :titulo="t('panel.estados.vacio')"
          :descripcion="t('panel.estados.vacioDescripcion')"
          icono="estados.informacion"
        />
        <slot v-else />
      </div>
      <template v-if="$slots.pie" #pie><slot name="pie" /></template>
    </TarjetaBase>
  </ControlPermiso>
</template>

<style scoped>
.widget-panel { height: 100%; }
.widget-panel__contenido { display: grid; min-width: 0; gap: var(--erp-separacion-elementos); align-content: start; }
.widget-panel__no-disponible { display: grid; gap: .23rem; color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-sm); }
.widget-panel__no-disponible span { display: flex; align-items: center; gap: .35rem; }
.widget-panel__no-disponible .widget-panel__sin-valor { color: var(--erp-color-texto); font-size: 1.7rem; line-height: 1; }
.widget-panel__estado { display: flex; justify-content: flex-end; }
.widget-panel__cargando { display: grid; gap: var(--erp-espacio-2); }
.widget-panel__solo-lectura { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
</style>
