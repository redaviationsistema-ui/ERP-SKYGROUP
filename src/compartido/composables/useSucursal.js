import { storeToRefs } from 'pinia'
import { useAlmacenContextoEmpresarial } from '@/almacenes/contexto-empresarial.almacen'

export function useSucursal() {
  const almacen = useAlmacenContextoEmpresarial()
  const {
    sucursalesDisponibles,
    sucursalActiva,
    sucursalProvisional,
    sucursalProvisionalId,
    estadoSucursales,
    error,
  } = storeToRefs(almacen)
  return {
    sucursalesDisponibles,
    sucursalActiva,
    sucursalProvisional,
    sucursalProvisionalId,
    estadoSucursales,
    error,
    cargarSucursales: almacen.cargarSucursales,
    seleccionarSucursal: almacen.seleccionarSucursalProvisional,
  }
}
