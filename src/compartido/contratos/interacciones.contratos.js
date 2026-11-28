import { TAMANOS_COMPONENTES } from './componentes.contratos'

export const TAMANOS_INTERACCIONES = Object.freeze([...TAMANOS_COMPONENTES, 'extragrande', 'completo'])
export const POSICIONES_PANEL = Object.freeze({ izquierda: 'left', derecha: 'right', arriba: 'top', abajo: 'bottom' })
export const MOTIVOS_CIERRE = Object.freeze({
  cancelar: 'cancelar',
  confirmar: 'confirmar',
  escape: 'escape',
  exterior: 'exterior',
  programatico: 'programatico',
})

export const propiedadesSuperficie = {
  modelValue: Boolean,
  titulo: String,
  descripcion: String,
  icono: String,
  tamano: { type: String, default: 'normal', validator: (valor) => TAMANOS_INTERACCIONES.includes(valor) },
  modal: { type: Boolean, default: true },
  cerrable: { type: Boolean, default: true },
  cerrarConEscape: { type: Boolean, default: true },
  cerrarAlExterior: Boolean,
  cargando: Boolean,
  bloquearCierre: Boolean,
}
