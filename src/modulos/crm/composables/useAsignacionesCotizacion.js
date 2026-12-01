import { computed, onScopeDispose, ref, toValue, watch } from 'vue'
import { useRegistro } from '@/compartido/composables/useRegistro'
import { esIdentificadorRecurso } from '@/compartido/contratos/recursos.contratos'
import { useEstadoCrm } from './useEstadoCrm'
import { puedeAsignacionCotizacion, servicioAsignacionesCotizacion as servicio } from '../servicios/asignaciones-cotizacion.servicio'

export function useDirectorioEjecutivosCotizacion({ incluirInactivos = false } = {}) {
  const { sesion, demostracion } = useEstadoCrm()
  const ejecutivos = ref([])
  const listo = ref(false)
  let revision = 0
  watch([
    demostracion, () => sesion.contextoEmpresarial.value, () => sesion.usuarioActual.value,
    () => puedeAsignacionCotizacion('ejecutivos'),
  ], async ([disponible, contexto, , permitido]) => {
    const turno = ++revision
    ejecutivos.value = []
    listo.value = false
    if (!disponible || !contexto?.sucursalId || !permitido) return
    try {
      const datos = await servicio.ejecutivos(incluirInactivos)
      if (turno === revision) {
        ejecutivos.value = datos
        listo.value = true
      }
    } catch { /* El selector permanece deshabilitado. */ }
  }, { immediate: true })
  onScopeDispose(() => { revision += 1 })
  return { ejecutivos, listo }
}

export function useAsignacionesCotizacion(id, modo) {
  const { sesion, demostracion } = useEstadoCrm()
  const esHistorial = modo === 'historial'
  const consulta = useRegistro({ consultar: esHistorial ? servicio.historial : servicio.consultar })
  const errorDisponibilidad = computed(() => {
    if (!puedeAsignacionCotizacion(modo) || (!esHistorial && !puedeAsignacionCotizacion('consultar'))) {
      return { tipo: 'autorizacion', claveMensaje: 'errores.api.accesoDenegado' }
    }
    if (!demostracion.value || !sesion.contextoEmpresarial.value?.sucursalId) {
      return { tipo: 'disponibilidad', claveMensaje: 'crm.asignacionesCotizacion.noDisponible' }
    }
    if (!esIdentificadorRecurso(toValue(id))) return { tipo: 'noEncontrado', claveMensaje: 'errores.api.noEncontrado' }
    return null
  })
  async function cargar() {
    if (!errorDisponibilidad.value) return consulta.consultar(toValue(id)).catch(() => undefined)
  }
  watch([() => toValue(id), errorDisponibilidad, () => sesion.contextoEmpresarial.value, () => sesion.usuarioActual.value], () => {
    consulta.restablecer()
    void cargar()
  }, { immediate: true })
  return { consulta, cargar, errorDisponibilidad, contexto: sesion.contextoEmpresarial }
}
