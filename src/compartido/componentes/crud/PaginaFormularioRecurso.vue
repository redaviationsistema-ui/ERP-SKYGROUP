<script>
export const propiedadesPaginaFormulario = {
  claveTitulo: { type: String, required: true },
  claveDescripcion: String,
  icono: String,
  configuracion: { type: Object, required: true },
  proteccion: { type: Object, required: true },
  acciones: { type: Object, default: () => ({ guardar: true, cancelar: true, restablecer: true }) },
  mostrarRegreso: { type: Boolean, default: true },
  guardadoConfirmado: Boolean,
  permitirReintentarCarga: Boolean,
}
export const eventosPaginaFormulario = ['guardar', 'salir', 'restablecer', 'reintentarCarga']
</script>

<script setup>
import { computed, unref } from 'vue'
import { useI18n } from 'vue-i18n'
import ContenedorPagina from '@/layouts/componentes/ContenedorPagina.vue'
import { obtenerClaveMensajeErrorApi } from '@/servicios/api/errores'
import BotonBase from '../botones/BotonBase.vue'
import EncabezadoPagina from '../estructura/EncabezadoPagina.vue'
import EstadoError from '../estados/EstadoError.vue'
import FormularioDinamico from '../formularios/FormularioDinamico.vue'
import ConfirmacionBase from '../interacciones/ConfirmacionBase.vue'
import AlertaBase from '../notificaciones/AlertaBase.vue'

const propiedades = defineProps({
  ...propiedadesPaginaFormulario,
  formulario: { type: Object, required: true },
  modo: { type: String, required: true },
  cargando: Boolean,
  formularioDisponible: { type: Boolean, default: true },
  bloquearGuardado: Boolean,
  incertidumbre: Boolean,
  claveIncertidumbre: String,
  errorCarga: Object,
  claveErrorCarga: String,
  errorGuardado: Object,
})
const emitir = defineEmits(eventosPaginaFormulario)
const { t } = useI18n()
const motivo = computed(() => unref(propiedades.proteccion.motivo))
const guardando = computed(() => Boolean(unref(propiedades.formulario.enviando)))
const accionesFormulario = computed(() => {
  const { guardar, ...acciones } = propiedades.acciones
  return {
    ...acciones,
    guardar: guardar && propiedades.bloquearGuardado ? { ...guardar, deshabilitado: true } : guardar,
  }
})
const erroresGuardado = computed(() => {
  if (!propiedades.errorGuardado || propiedades.incertidumbre) return {}
  const clave = obtenerClaveMensajeErrorApi(propiedades.errorGuardado)
  return clave ? { '': [t(clave)] } : {}
})

function salir(origen) {
  if (!guardando.value && !motivo.value) emitir('salir', origen)
}

function guardar() {
  if (!guardando.value && !motivo.value && !propiedades.bloquearGuardado && propiedades.formularioDisponible) emitir('guardar')
}

async function restablecer() {
  if (await propiedades.proteccion.solicitarRestablecimiento()) emitir('restablecer')
}

function resolverConfirmacion(aceptada) {
  propiedades.proteccion.resolverConfirmacion(aceptada)
}

const titulosConfirmacion = {
  restablecer: 'formulario.confirmarRestablecimiento',
  recargar: 'formulario.confirmarRecargaEdicion',
}
const esSlotFormulario = (nombre) => nombre.startsWith('campo-') || nombre.startsWith('opcion-')
  || nombre.startsWith('seccion-') || ['cargando', 'resumen', 'indicador', 'accionesAdicionales'].includes(nombre)
</script>

<template>
  <ContenedorPagina class="pagina-formulario-recurso">
    <EncabezadoPagina
      :titulo="t(claveTitulo)" :descripcion="claveDescripcion ? t(claveDescripcion) : ''" :icono="icono"
    >
      <template v-if="mostrarRegreso || $slots.navegacion" #navegacion>
        <BotonBase v-if="mostrarRegreso" :etiqueta="t('acciones.regresar')" icono="regresar"
          variante="secundario" apariencia="texto" :deshabilitado="guardando"
          @click="salir('regresar')" />
        <slot name="navegacion" />
      </template>
      <template v-if="$slots.encabezado" #contenido-adicional><slot name="encabezado" /></template>
    </EncabezadoPagina>

    <AlertaBase v-if="incertidumbre" variante="advertencia" :mensaje="t(claveIncertidumbre)" />
    <EstadoError v-if="errorCarga && !cargando" :error="errorCarga" :mensaje="claveErrorCarga ? t(claveErrorCarga) : undefined"
      :permitir-reintentar="permitirReintentarCarga" @reintentar="emitir('reintentarCarga')" />
    <FormularioDinamico
      v-else-if="cargando || formularioDisponible"
      :configuracion="configuracion" :formulario="formulario" :modo="modo" :cargando="cargando"
      :guardado-confirmado="guardadoConfirmado" :errores="erroresGuardado" :acciones="accionesFormulario"
      @guardar="guardar" @cancelar="salir('cancelar')" @restablecer="restablecer"
    >
      <template v-for="nombre in Object.keys($slots).filter(esSlotFormulario)" #[nombre]="alcance">
        <slot :name="nombre" v-bind="alcance || {}" />
      </template>
    </FormularioDinamico>
    <slot />

    <ConfirmacionBase
      :model-value="Boolean(motivo)"
      :titulo="t(titulosConfirmacion[motivo] || 'interacciones.descartarCambios')"
      :etiqueta-confirmar="t(motivo === 'restablecer' ? 'acciones.restablecer' : 'interacciones.descartar')"
      @confirmar="resolverConfirmacion(true)"
      @update:model-value="resolverConfirmacion(false)"
    />
  </ContenedorPagina>
</template>

<style scoped>
.pagina-formulario-recurso { grid-template-columns: minmax(0, 1fr); }
.pagina-formulario-recurso :deep(.encabezado-pagina__navegacion) {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--erp-separacion-elementos);
}
</style>
