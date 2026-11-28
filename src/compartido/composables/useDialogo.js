import { onBeforeUnmount, shallowRef, watch } from 'vue'
import { MOTIVOS_CIERRE } from '../contratos/interacciones.contratos'

const dialogosActivos = []

export function useDialogo(propiedades, emitir) {
  const superficie = shallowRef()
  let origen
  let motivo
  const dialogo = { superficie }

  function retirar() {
    const indice = dialogosActivos.indexOf(dialogo)
    if (indice !== -1) dialogosActivos.splice(indice, 1)
  }

  function solicitarCierre(razon = MOTIVOS_CIERRE.cancelar) {
    if (!propiedades.modelValue || !propiedades.cerrable || propiedades.bloquearCierre || propiedades.cargando) return
    emitir('solicitarCierre', razon)
    if (propiedades.interceptarCierre) return
    motivo = razon
    emitir('update:modelValue', false)
  }

  function alPulsarTecla(evento) {
    if (evento.key !== 'Escape' || evento.defaultPrevented || evento.isComposing || evento.repeat) return
    if (dialogosActivos.at(-1) !== dialogo) return
    if (propiedades.cerrarConEscape) solicitarCierre(MOTIVOS_CIERRE.escape)
  }

  function abrir() {
    emitir('abrir')
  }

  function cerrar() {
    if (propiedades.panel && !propiedades.modelValue && origen?.isConnected) origen.focus()
    emitir('cerrar', motivo ?? MOTIVOS_CIERRE.programatico)
  }

  watch(() => propiedades.modelValue, (abierto) => {
    if (abierto) {
      origen = document.activeElement
      motivo = undefined
      dialogosActivos.push(dialogo)
    } else {
      retirar()
    }
  }, { immediate: true, flush: 'sync' })

  onBeforeUnmount(() => {
    const restaurar = dialogosActivos.at(-1) === dialogo
    retirar()
    if (restaurar && origen?.isConnected) origen.focus()
  })

  return { superficie, abrir, cerrar, solicitarCierre, alPulsarTecla }
}
