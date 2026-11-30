import { onScopeDispose, readonly, shallowRef } from 'vue'
import { onBeforeRouteLeave, onBeforeRouteUpdate } from 'vue-router'
import { salidaForzosaSolicitud } from '@/servicios/api/gestor-solicitudes'

/** Vincula la protección del borrador a la vista registrada en el router. */
export function useProteccionFormulario(formulario, { identificarBorrador } = {}) {
  const motivo = shallowRef(null)
  let pendiente

  function resolverConfirmacion(confirmado) {
    if (!pendiente) return
    const { resolver } = pendiente
    pendiente = undefined
    motivo.value = null
    resolver(confirmado && !formulario.enviando.value)
  }

  function solicitar(accion) {
    if (formulario.enviando.value) return false
    if (pendiente) return accion === 'salir' && motivo.value === accion ? pendiente.promesa : false
    if (!formulario.modificado.value) return true

    let resolver
    const promesa = new Promise((resolverPromesa) => { resolver = resolverPromesa })
    pendiente = { promesa, resolver }
    motivo.value = accion
    return promesa
  }

  // Regresar, Cancelar y las demás navegaciones comparten esta única guardia.
  onBeforeRouteLeave(() => {
    if (salidaForzosaSolicitud()) {
      resolverConfirmacion(false)
      return true
    }
    return solicitar('salir')
  })
  if (identificarBorrador) {
    onBeforeRouteUpdate((destino, origen) => Object.is(identificarBorrador(destino), identificarBorrador(origen))
      || solicitar('salir'))
  }
  onScopeDispose(() => resolverConfirmacion(false))

  return {
    motivo: readonly(motivo),
    solicitarRestablecimiento: () => solicitar('restablecer'),
    solicitarRecarga: () => solicitar('recargar'),
    resolverConfirmacion,
  }
}
