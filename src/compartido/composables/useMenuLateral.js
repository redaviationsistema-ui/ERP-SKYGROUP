import { storeToRefs } from 'pinia'
import { useAlmacenInterfaz } from '@/almacenes/interfaz.almacen'

export function useMenuLateral() {
  const almacen = useAlmacenInterfaz()
  const { menuLateralColapsado, menuMovilAbierto } = storeToRefs(almacen)
  return {
    menuLateralColapsado,
    menuMovilAbierto,
    alternarMenuLateral: almacen.alternarMenuLateral,
    abrirMenuMovil: almacen.abrirMenuMovil,
    cerrarMenuMovil: almacen.cerrarMenuMovil,
    alternarMenuMovil: almacen.alternarMenuMovil,
  }
}
