import { readonly, shallowRef } from 'vue'
import { obtenerModulosNavegables } from '@/modulos'

const ids = shallowRef([])
const navegables = new Set(obtenerModulosNavegables().map(({ id }) => id))

export function registrarVisitaModulo(ruta) {
  const id = ruta.meta.moduloId
  if (navegables.has(id)) ids.value = [id, ...ids.value.filter((anterior) => anterior !== id)].slice(0, 8)
}

export function useModulosRecientes() {
  return {
    recientes: readonly(ids),
    limpiarHistorial: () => { ids.value = [] },
  }
}
