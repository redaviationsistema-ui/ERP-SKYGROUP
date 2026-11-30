import { computed, getCurrentScope, onScopeDispose, readonly, shallowRef } from 'vue'
import { esIdentificadorRecurso } from '../contratos/recursos.contratos'
import { interpretarErrorRecurso } from '../contratos/colecciones.contratos'
import { useSolicitud } from './useSolicitud'
import { registrarObservadorSolicitudes } from '@/servicios/api/gestor-solicitudes'

export function useRegistro(servicio, { opcionesSolicitud = {}, alcanceSolicitud = 'contexto' } = {}) {
  const identificador = shallowRef(null)
  let opcionesVigentes = {}
  const solicitud = useSolicitud((id, opciones, { signal }) => {
    if (typeof servicio.consultar !== 'function') throw new TypeError('La operación consultar no está habilitada.')
    return servicio.consultar(id, { ...opciones, signal })
  }, { signal: (_, opciones) => opciones.signal, interpretarError: interpretarErrorRecurso, alcanceSolicitud, tipoOperacion: 'lectura' })

  function consultar(id, opciones = {}) {
    if (!esIdentificadorRecurso(id)) throw new TypeError('Identificador de recurso ausente o inválido.')
    solicitud.restablecer()
    identificador.value = id
    const { signal, ...vigentes } = opciones
    opcionesVigentes = vigentes
    return solicitud.ejecutar(id, { ...opcionesSolicitud, ...vigentes, ...(signal !== undefined ? { signal } : {}) })
  }

  function recargar(opciones = {}) {
    if (identificador.value === null) return Promise.resolve(undefined)
    return consultar(identificador.value, { ...opcionesVigentes, ...opciones })
  }

  function restablecer() {
    solicitud.restablecer()
    identificador.value = null
    opcionesVigentes = {}
  }

  const retirarObservadorContexto = registrarObservadorSolicitudes(restablecer)
  if (getCurrentScope()) onScopeDispose(retirarObservadorContexto)

  return {
    registro: computed(() => solicitud.datos.value?.datos ?? null),
    identificador: readonly(identificador),
    cargando: readonly(solicitud.cargando),
    error: readonly(solicitud.error),
    estado: readonly(solicitud.estado),
    consultar,
    recargar,
    cancelar: solicitud.cancelar,
    limpiarError: solicitud.limpiarError,
    restablecer,
  }
}
