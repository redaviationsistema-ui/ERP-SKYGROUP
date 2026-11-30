import { useRecursoCrm } from './useRecursoCrm'

export function useEmpresas(opciones = {}) {
  return useRecursoCrm('empresas', opciones)
}
