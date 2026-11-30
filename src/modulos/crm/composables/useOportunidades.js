import { useRecursoCrm } from './useRecursoCrm'

export function useOportunidades(opciones = {}) {
  return useRecursoCrm('oportunidades', opciones)
}
