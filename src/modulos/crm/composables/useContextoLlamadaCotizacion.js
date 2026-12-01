import { computed, toValue, watch } from 'vue'
import { esIdentificadorRecurso } from '@/compartido/contratos/recursos.contratos'
import { useRegistro } from '@/compartido/composables/useRegistro'
import { useEstadoCrm } from './useEstadoCrm'
import { puedeConsultarLlamadasCotizacion, puedeVincularLlamadaCotizacion, servicioLlamadas } from '../servicios/llamadas.servicio'

export function useContextoLlamadaCotizacion(id, { escritura = false } = {}) {
  const { demostracion, sesion } = useEstadoCrm()
  const consulta = useRegistro({
    consultar: (identificador, opciones) => servicioLlamadas.consultarCotizacionLlamada(identificador, { ...opciones, escritura }),
  })
  const errorDisponibilidad = computed(() => {
    const valor = toValue(id)
    if (valor === undefined) return null
    if (!esIdentificadorRecurso(valor)) return { tipo: 'noEncontrado', claveMensaje: 'errores.api.noEncontrado' }
    if (!(escritura ? puedeVincularLlamadaCotizacion() : puedeConsultarLlamadasCotizacion())) {
      return { tipo: 'autorizacion', claveMensaje: 'errores.api.accesoDenegado' }
    }
    const lecturaLocal = import.meta.env.DEV && !import.meta.env.PROD && import.meta.env.VITE_MODO_DEMOSTRACION === 'true'
      && sesion.modoDemostracionActivo.value
    if (!(escritura ? demostracion.value : lecturaLocal) || !sesion.contextoEmpresarial.value?.sucursalId) {
      return { tipo: 'disponibilidad', claveMensaje: 'crm.llamadas.noDisponible' }
    }
    return null
  })
  function cargar() {
    if (toValue(id) !== undefined && !errorDisponibilidad.value) void consulta.consultar(toValue(id)).catch(() => {})
  }
  watch([() => toValue(id), errorDisponibilidad, () => sesion.contextoEmpresarial.value, () => sesion.usuarioActual.value], () => {
    consulta.restablecer()
    cargar()
  }, { immediate: true })
  return { consulta, cargar, errorDisponibilidad }
}
