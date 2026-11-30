import { useRecursoCrm } from './useRecursoCrm'

export function useContactos(opciones = {}) {
  return useRecursoCrm('contactos', opciones)
}
