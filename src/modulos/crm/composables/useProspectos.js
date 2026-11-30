import { useRecursoCrm } from './useRecursoCrm'

export function useProspectos(opciones = {}) {
  return useRecursoCrm('prospectos', opciones)
}
