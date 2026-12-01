import { computed, ref, toValue, watch } from 'vue'
import { esIdentificadorRecurso } from '@/compartido/contratos/recursos.contratos'
import { useEstadoCrm } from './useEstadoCrm'
import { servicioSeguimientos, servicioTareas, servicioActividades, servicioLlamadas } from '../servicios'
import { puedeConsultarCompromiso, puedeGestionarCompromiso } from '../servicios/contexto-compromiso-cotizacion'

const servicios = { seguimientos: servicioSeguimientos, tareas: servicioTareas, actividades: servicioActividades }

export function useContextoCompromisoCotizacion(recurso, { cotizacion, llamada, escritura = false } = {}) {
  const { sesion, demostracion } = useEstadoCrm()
  const datos = ref(null)
  const error = ref(null)
  const cargando = ref(false)
  const requerido = computed(() => toValue(cotizacion) !== undefined || toValue(llamada) !== undefined)
  let claveCreacion
  watch([
    () => toValue(cotizacion), () => toValue(llamada), () => sesion.contextoEmpresarial.value,
    () => sesion.usuarioActual.value, demostracion, () => puedeConsultarCompromiso(toValue(recurso)),
  ], async ([cotizacionId, llamadaId, contexto, , local], _, limpiar) => {
    const controlador = new AbortController()
    limpiar(() => controlador.abort())
    const { signal } = controlador
    datos.value = null
    error.value = null
    cargando.value = requerido.value
    claveCreacion = null
    if (!requerido.value) return
    try {
      if (!local || !contexto?.sucursalId) throw new Error('Servicio no disponible.')
      const opciones = { signal, escritura }
      const origen = llamadaId === undefined ? null : (await consultarLlamada(llamadaId, opciones)).datos
      if (signal.aborted) return
      const id = cotizacionId ?? origen?.cotizacion?.id
      if (cotizacionId !== undefined && !esIdentificadorRecurso(cotizacionId)) throw new Error('Cotización inválida.')
      if (origen?.cotizacion && String(origen.cotizacion.id) !== String(id)) throw new Error('Cotización discordante.')
      const tipo = toValue(recurso)
      if (id != null && !(escritura ? puedeGestionarCompromiso(tipo) : puedeConsultarCompromiso(tipo))) {
        throw Object.assign(new Error('Permiso no disponible.'), { api: { claveMensaje: 'errores.api.accesoDenegado' } })
      }
      const vinculo = id == null ? null : (await servicios[tipo].consultarCotizacionCompromiso(id, opciones)).datos
      if (!signal.aborted) datos.value = { ...vinculo, origen }
    } catch (causa) {
      if (!signal.aborted) error.value = { tipo: causa.api?.tipo ?? 'validacion', claveMensaje: causa.api?.claveMensaje ?? 'crm.compromisosCotizacion.noDisponible' }
    } finally {
      if (!signal.aborted) cargando.value = false
    }
  }, { immediate: true, flush: 'sync' })

  function referenciaCreacion() {
    if (!datos.value?.cotizacion) return {}
    claveCreacion ??= crypto.randomUUID()
    return { cotizacionId: datos.value.cotizacion.id, claveCreacion }
  }
  return { datos, error, cargando, requerido, referenciaCreacion }
}

function consultarLlamada(id, opciones) {
  if (!esIdentificadorRecurso(id)) throw new Error('Identificador de llamada inválido.')
  return servicioLlamadas.consultar(id, opciones)
}
