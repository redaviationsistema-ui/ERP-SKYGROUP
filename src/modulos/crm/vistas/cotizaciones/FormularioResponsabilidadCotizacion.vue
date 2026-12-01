<script setup>
import { computed, onScopeDispose, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import PaginaDetalle from '@/compartido/componentes/crud/PaginaDetalle.vue'
import SelectorBase from '@/compartido/componentes/formularios/SelectorBase.vue'
import AreaTexto from '@/compartido/componentes/formularios/AreaTexto.vue'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import ConfirmacionBase from '@/compartido/componentes/interacciones/ConfirmacionBase.vue'
import { useAsignacionesCotizacion, useDirectorioEjecutivosCotizacion } from '../../composables/useAsignacionesCotizacion'
import { servicioAsignacionesCotizacion as servicio } from '../../servicios/asignaciones-cotizacion.servicio'

const props = defineProps({ reasignar: Boolean })
const ruta = useRoute()
const router = useRouter()
const { t } = useI18n()
const id = computed(() => ruta.params.id)
const modo = props.reasignar ? 'reasignar' : 'asignar'
const { consulta, cargar, errorDisponibilidad, contexto } = useAsignacionesCotizacion(id, modo)
const { ejecutivos, listo } = useDirectorioEjecutivosCotizacion()
const ejecutivoId = ref(null)
const motivo = ref('')
const pendiente = ref(null)
const guardando = ref(false)
const error = ref(null)
let controlador

const actual = computed(() => consulta.registro.value?.asignacion)
const coincideModo = computed(() => consulta.registro.value && Boolean(actual.value) === props.reasignar)
const opciones = computed(() => ejecutivos.value.filter(({ id }) => String(id) !== String(actual.value?.ejecutivo.id))
  .map(({ id, nombre }) => ({ valor: id, etiqueta: nombre })))
const nombreElegido = computed(() => opciones.value.find(({ valor }) => valor === ejecutivoId.value)?.etiqueta)
const valido = computed(() => coincideModo.value && listo.value && nombreElegido.value
  && (!props.reasignar || motivo.value.trim().length > 0) && motivo.value.trim().length <= 500)
const mostrarConfirmacion = computed({
  get: () => pendiente.value !== null,
  set: (visible) => { if (!visible && !guardando.value) pendiente.value = null },
})
function cancelarOperacion() {
  controlador?.abort()
  pendiente.value = null
}
watch([id, contexto, errorDisponibilidad], () => {
  cancelarOperacion()
  ejecutivoId.value = null
  motivo.value = ''
  error.value = null
})
onScopeDispose(cancelarOperacion)

function preparar() {
  if (!valido.value || guardando.value || pendiente.value) return
  error.value = null
  pendiente.value = {
    id: id.value, nombre: nombreElegido.value,
    datos: { ejecutivoId: ejecutivoId.value, motivo: motivo.value.trim(), ...(props.reasignar ? { asignacionEsperadaId: actual.value.id } : {}) },
  }
}

async function confirmar() {
  if (!pendiente.value || guardando.value || errorDisponibilidad.value) return
  const { id: destino, datos } = pendiente.value
  const operacion = new AbortController()
  controlador = operacion
  guardando.value = true
  try {
    await servicio[modo](destino, datos, { signal: operacion.signal })
    if (!operacion.signal.aborted) {
      pendiente.value = null
      await router.replace({ name: 'crm-cotizaciones-asignaciones' })
    }
  } catch (causa) {
    if (operacion.signal.aborted) return
    pendiente.value = null
    error.value = causa.api?.claveMensaje ?? 'errores.api.inesperado'
    if (causa.api?.estado === 409) {
      ejecutivoId.value = null
      await cargar()
    }
  } finally { guardando.value = false }
}
</script>

<template>
  <PaginaDetalle :clave-titulo="`crm.asignacionesCotizacion.${modo}`" :referencia="id" :consulta="consulta"
    :error-carga="errorDisponibilidad" :permitir-reintentar-carga="!errorDisponibilidad" :mostrar-recargar="false"
    :regresar="{ name: 'crm-cotizaciones-asignaciones' }" @reintentar-carga="cargar">
    <template #contenido-adicional="{ registro }">
      <form v-if="registro && !errorDisponibilidad" class="formulario-responsabilidad" @submit.prevent="preparar">
        <p>{{ registro.folio ?? registro.id }} · {{ actual?.ejecutivo.nombre ?? t('crm.asignacionesCotizacion.sinAsignar') }}</p>
        <p v-if="!coincideModo" role="status">{{ t('crm.asignacionesCotizacion.conflicto') }}</p>
        <p v-else-if="!listo || !opciones.length" role="status">{{ t('crm.asignacionesCotizacion.directorioNoDisponible') }}</p>
        <SelectorBase v-model="ejecutivoId" :etiqueta="t('crm.asignacionesCotizacion.responsable')" :opciones="opciones"
          :deshabilitado="!listo || !coincideModo || guardando || !opciones.length" obligatorio filtrable />
        <AreaTexto v-model="motivo" :etiqueta="t('crm.asignacionesCotizacion.motivo')" :obligatorio="reasignar"
          :longitud-maxima="500" :deshabilitado="!coincideModo || guardando" />
        <BotonBase tipo="submit" :etiqueta="t('acciones.continuar')" :deshabilitado="!valido || guardando" />
        <p v-if="error" role="alert">{{ t(error) }}</p>
      </form>
    </template>
  </PaginaDetalle>
  <ConfirmacionBase v-model="mostrarConfirmacion" :titulo="t('crm.asignacionesCotizacion.confirmacion')"
    :mensaje="pendiente ? t('crm.asignacionesCotizacion.confirmarResponsable', { nombre: pendiente.nombre }) : ''"
    :cargando="guardando" @confirmar="confirmar" />
</template>

<style scoped>
.formulario-responsabilidad { display: grid; gap: var(--erp-espacio-2); width: min(100%, 38rem); }
.formulario-responsabilidad button { justify-self: start; }
.formulario-responsabilidad p { margin: 0; }
</style>
