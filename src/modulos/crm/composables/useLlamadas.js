import { useRecursoCrm } from './useRecursoCrm'

export function useLlamadas(opciones = {}) {
  return useRecursoCrm('llamadas', opciones)
}
