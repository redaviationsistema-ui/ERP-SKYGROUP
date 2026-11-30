import { computed, getCurrentScope, onScopeDispose, readonly, shallowRef } from 'vue'
import { esIdentificadorRecurso } from '../contratos/recursos.contratos'
import { useMutacionesRecurso } from './useMutacionesRecurso'
import { autorizarEnSesionActual } from './useAutorizacion'

export function useAccionesRecurso(servicio, opciones = {}) {
  const mutaciones = useMutacionesRecurso(servicio, opciones)
  const registroSeleccionado = shallowRef(null)
  const identificador = shallowRef(null)
  const accionSolicitada = shallowRef(null)
  const confirmacionAbierta = shallowRef(false)
  const resultado = shallowRef(null)
  const error = shallowRef(null)

  function accionAutorizada(accion) {
    const requisitos = (typeof accion === 'object' && accion !== null
      ? accion.requisitosAutorizacion ?? accion.autorizacion
      : undefined) ?? opciones.requisitosAutorizacion
    return autorizarEnSesionActual(requisitos)
  }

  function seleccionar(registro, id) {
    if (registro == null && id == null) return
    const actual = id ?? registro?.id
    if (!esIdentificadorRecurso(actual)) throw new TypeError('Identificador de recurso ausente o inválido.')
    registroSeleccionado.value = registro
    identificador.value = actual
  }

  function solicitar(accion, registro, id) {
    if (mutaciones.ocupado.value) return false
    if (!accionAutorizada(accion)) {
      error.value = new Error('La autorización para ejecutar esta acción no está confirmada.')
      return false
    }
    seleccionar(registro, id)
    accionSolicitada.value = accion
    resultado.value = null
    error.value = null
    confirmacionAbierta.value = Boolean(typeof accion === 'object' ? accion.confirmar : false)
    if (!confirmacionAbierta.value) return ejecutar()
    return true
  }

  async function ejecutar() {
    if (mutaciones.ocupado.value || !accionSolicitada.value || identificador.value === null) return undefined
    const accion = typeof accionSolicitada.value === 'object'
      ? accionSolicitada.value : { id: String(accionSolicitada.value), tipo: 'individual' }
    if (!accionAutorizada(accion)) {
      error.value = new Error('La autorización para ejecutar esta acción ya no está disponible.')
      confirmacionAbierta.value = false
      return undefined
    }
    if (accion.tipo === 'navegacion') return resultado.value = { confirmado: true, accion: accion.id }
    if (typeof accion.ejecutora === 'function') {
      try {
        const valor = await accion.ejecutora({ registro: registroSeleccionado.value, identificador: identificador.value })
        resultado.value = valor ?? { confirmado: true, accion: accion.id }
        error.value = null
        return resultado.value
      } catch (causa) {
        error.value = causa
        return undefined
      }
    }
    if (!mutaciones.eliminar) throw new TypeError('El servicio no admite eliminación individual.')
    const respuesta = await mutaciones.eliminar(identificador.value)
    if (!respuesta) {
      error.value = mutaciones.error.value
      if (mutaciones.incertidumbre.value) {
        resultado.value = { confirmado: false, incierto: true, accion: accion.id }
      }
      return undefined
    }
    resultado.value = { confirmado: true, accion: accion.id, respuesta, incertidumbre: mutaciones.incertidumbre.value }
    await opciones.recargar?.()
    await opciones.actualizarSeleccion?.()
    error.value = null
    return resultado.value
  }

  function confirmar() {
    confirmacionAbierta.value = false
    return ejecutar()
  }

  function cancelar() {
    if (mutaciones.ocupado.value) return false
    confirmacionAbierta.value = false
    accionSolicitada.value = null
    return true
  }

  function cerrar() {
    mutaciones.cancelar()
  }

  if (getCurrentScope()) onScopeDispose(() => mutaciones.cancelar())

  return {
    registroSeleccionado: readonly(registroSeleccionado),
    identificador: readonly(identificador),
    accionSolicitada: readonly(accionSolicitada),
    confirmacionAbierta: readonly(confirmacionAbierta),
    ejecutando: mutaciones.ocupado,
    eliminando: mutaciones.eliminando,
    incertidumbre: mutaciones.incertidumbre,
    resultado: readonly(resultado),
    error: readonly(error),
    mutaciones,
    seleccionar,
    solicitar,
    ejecutar,
    confirmar,
    cancelar,
    cerrar,
  }
}
