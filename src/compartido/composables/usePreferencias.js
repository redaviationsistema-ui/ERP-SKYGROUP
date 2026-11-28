import { storeToRefs } from 'pinia'
import { useAlmacenPreferencias } from '@/almacenes/preferencias.almacen'

export function usePreferencias() {
  const almacen = useAlmacenPreferencias()
  const { tema, idioma, densidad } = storeToRefs(almacen)
  return {
    tema, idioma, densidad,
    cambiarTema: almacen.cambiarTema,
    cambiarIdioma: almacen.cambiarIdioma,
    cambiarDensidad: almacen.cambiarDensidad,
    restablecerPreferencias: almacen.restablecerPreferencias,
  }
}
