import { useRecursoCrm } from './useRecursoCrm'

export function useClientes(opciones = {}) {
  return useRecursoCrm('clientes', opciones)
}
