<script setup>
import { computed, unref } from 'vue'
import { useI18n } from 'vue-i18n'
import ContenedorPagina from '@/layouts/componentes/ContenedorPagina.vue'
import EncabezadoPagina from '../estructura/EncabezadoPagina.vue'
import EstadoError from '../estados/EstadoError.vue'
import EstadoSolicitud from '../estados/EstadoSolicitud.vue'
import EstadoVacio from '../estados/EstadoVacio.vue'
import AlertaBase from '../notificaciones/AlertaBase.vue'
import DetalleDinamico from '../detalles/DetalleDinamico.vue'
import AccionesDetalle from '../detalles/AccionesDetalle.vue'

const propiedades = defineProps({
  claveTitulo: { type: String, required: true },
  claveDescripcion: String,
  descripcion: String,
  icono: String,
  referencia: { type: [String, Number], default: undefined },
  consulta: { type: Object, default: null },
  recurso: { type: Object, default: null },
  configuracion: { type: [Object, Array], default: () => ({ campos: [] }) },
  errorCarga: Object,
  acciones: { type: Array, default: () => [] },
  mostrarRegreso: { type: Boolean, default: true },
  mostrarEditar: Boolean,
  mostrarRecargar: { type: Boolean, default: true },
  regresar: { type: [String, Object, Boolean], default: true },
  editar: { type: [String, Object, Boolean], default: false },
  recargar: { type: [String, Object, Boolean], default: false },
  conservarDatos: Boolean,
  permitirReintentarCarga: { type: Boolean, default: true },
})
const emitir = defineEmits(['reintentarCarga', 'regresar', 'editar', 'seleccionarAccion'])
const { t } = useI18n()
const consultaActual = computed(() => propiedades.recurso ?? propiedades.consulta)
const estado = computed(() => unref(consultaActual.value?.estado) ?? 'inactivo')
const cargando = computed(() => unref(consultaActual.value?.cargando) ?? estado.value === 'cargando')
const error = computed(() => propiedades.errorCarga ?? unref(consultaActual.value?.error) ?? null)
const registroSinValidar = computed(() => unref(consultaActual.value?.registro) ?? null)
const registro = computed(() => {
  const datos = registroSinValidar.value
  if (datos == null) return null
  if (propiedades.referencia !== undefined && Object.hasOwn(datos, 'id')
    && String(datos.id) !== String(propiedades.referencia)) return null
  return datos
})

function recargar() { emitir('reintentarCarga') }
function seleccionar(id) { emitir('seleccionarAccion', id) }
</script>

<template>
  <ContenedorPagina class="pagina-detalle">
    <EncabezadoPagina
      :titulo="t(claveTitulo)" :descripcion="claveDescripcion ? t(claveDescripcion) : descripcion" :icono="icono"
    >
      <template v-if="mostrarRegreso || mostrarEditar || mostrarRecargar || $slots.navegacion" #navegacion>
        <slot name="navegacion" />
      </template>
      <template v-if="$slots.encabezado || $slots.acciones || mostrarRegreso || mostrarEditar || mostrarRecargar || acciones.length" #acciones>
        <slot name="encabezado" />
        <AccionesDetalle
          :acciones="acciones" :mostrar-regreso="mostrarRegreso" :mostrar-editar="mostrarEditar"
          :mostrar-recargar="mostrarRecargar" :regresar="regresar" :editar="editar"
          :deshabilitado="cargando"
          @regresar="emitir('regresar')" @editar="emitir('editar')" @recargar="recargar"
          @seleccionar="seleccionar"
        />
        <slot name="acciones" />
      </template>
      <template v-if="referencia !== undefined || $slots.resumen || $slots['contenido-adicional']" #contenido-adicional>
        <p v-if="referencia !== undefined" class="pagina-detalle__referencia">{{ t('formulario.referenciaRegistro', { referencia }) }}</p>
        <slot name="resumen" :registro="registro" />
        <slot name="contenido-adicional" :registro="registro" />
      </template>
    </EncabezadoPagina>

    <EstadoError v-if="errorCarga && !cargando" :error="errorCarga"
      :permitir-reintentar="permitirReintentarCarga" @reintentar="recargar" />
    <EstadoSolicitud
      v-else
      :estado="estado" :datos="registro" :error="error" variante-carga="esqueleto"
      :conservar-datos="conservarDatos" :permitir-reintentar="permitirReintentarCarga"
      @reintentar="recargar"
    >
      <template #default="{ datos }">
        <DetalleDinamico v-if="datos != null" :configuracion="configuracion" :registro="datos" :cargando="cargando">
          <template v-for="nombre in Object.keys($slots).filter((clave) => clave.startsWith('campo-') || clave.startsWith('seccion-'))" #[nombre]="alcance">
            <slot :name="nombre" v-bind="alcance || {}" />
          </template>
          <template #default="alcance"><slot :registro="alcance.registro" :campos="alcance.campos" /></template>
        </DetalleDinamico>
      </template>
      <template #vacio>
        <EstadoVacio />
      </template>
      <template #cancelado>
        <AlertaBase variante="advertencia" :mensaje="t('errores.api.cancelada')" />
      </template>
    </EstadoSolicitud>
    <slot v-if="registro == null" :registro="registro" :estado="estado" :error="error" />
  </ContenedorPagina>
</template>

<style scoped>
.pagina-detalle { grid-template-columns: minmax(0, 1fr); }
.pagina-detalle__referencia { margin: 0; overflow-wrap: anywhere; }
</style>
