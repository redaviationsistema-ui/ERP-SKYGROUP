<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import BotonBase from '../botones/BotonBase.vue'
import PaginaFormularioRecurso, { eventosPaginaFormulario, propiedadesPaginaFormulario } from './PaginaFormularioRecurso.vue'

const propiedades = defineProps({
  ...propiedadesPaginaFormulario,
  recurso: { type: Object, required: true },
  referencia: { type: [String, Number], default: undefined },
  errorCarga: Object,
  permitirRecargarConflicto: Boolean,
})
const emitir = defineEmits(eventosPaginaFormulario)
const { t } = useI18n()
const disponible = computed(() => propiedades.recurso.modo.value === 'editar'
  && propiedades.recurso.listo.value && !propiedades.errorCarga)
const cancelada = computed(() => propiedades.recurso.estadoConsulta.value === 'cancelado' && !propiedades.errorCarga)
const errorCargaActual = computed(() => propiedades.errorCarga ?? propiedades.recurso.errorConsulta.value
  ?? (cancelada.value ? {} : undefined))
const cargando = computed(() => !disponible.value && !errorCargaActual.value
  && ['inactivo', 'cargando', 'exitoso'].includes(propiedades.recurso.estadoConsulta.value))
const mostrarRecarga = computed(() => propiedades.permitirRecargarConflicto && disponible.value
  && propiedades.recurso.errorGuardado.value?.estado === 409)
const reenviarSlot = (nombre) => nombre !== 'encabezado'

async function recargar() {
  if (await propiedades.proteccion.solicitarRecarga()) emitir('reintentarCarga')
}
</script>

<template>
  <PaginaFormularioRecurso
    class="pagina-edicion" modo="editar"
    :clave-titulo="claveTitulo" :clave-descripcion="claveDescripcion" :icono="icono"
    :configuracion="configuracion" :formulario="recurso.formulario" :proteccion="proteccion"
    :acciones="acciones" :mostrar-regreso="mostrarRegreso" :guardado-confirmado="guardadoConfirmado"
    :cargando="cargando" :formulario-disponible="disponible"
    :error-carga="errorCargaActual" :clave-error-carga="cancelada ? 'formulario.consultaEdicionCancelada' : undefined"
    :error-guardado="recurso.errorGuardado.value" :permitir-reintentar-carga="permitirReintentarCarga"
    :incertidumbre="recurso.incertidumbre.value" clave-incertidumbre="formulario.edicionIncierta"
    @guardar="emitir('guardar')" @salir="emitir('salir', $event)"
    @restablecer="emitir('restablecer')" @reintentar-carga="recargar"
  >
    <template v-for="nombre in Object.keys($slots).filter(reenviarSlot)" #[nombre]="alcance">
      <slot :name="nombre" v-bind="alcance || {}" />
    </template>
    <template v-if="referencia !== undefined || mostrarRecarga || $slots.encabezado" #encabezado>
      <p v-if="referencia !== undefined" class="pagina-edicion__referencia">{{ t('formulario.referenciaRegistro', { referencia }) }}</p>
      <BotonBase v-if="mostrarRecarga" :etiqueta="t('formulario.consultarNuevamente')" icono="actualizar"
        variante="secundario" apariencia="contorno" :deshabilitado="recurso.guardando.value" @click="recargar" />
      <slot name="encabezado" />
    </template>
  </PaginaFormularioRecurso>
</template>

<style scoped>
.pagina-edicion__referencia { margin: 0; overflow-wrap: anywhere; }
</style>
