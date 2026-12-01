import { useRecursoCrm } from './useRecursoCrm'

export function useLineasNegocio(opciones = {}) {
  return useRecursoCrm('lineasNegocio', opciones)
}
