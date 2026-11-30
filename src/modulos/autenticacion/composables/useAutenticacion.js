import { useSesion } from '@/compartido/composables/useSesion'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'

/** Coordina las futuras vistas de autenticación mediante el almacén compartido. */
export function useAutenticacion() {
  const sesion = useSesion()
  const almacen = useAlmacenSesion()

  return {
    ...sesion,
    iniciarSesion: almacen.iniciarSesion,
    ...(import.meta.env.DEV === true
      && import.meta.env.PROD === false
      && import.meta.env.MODE === 'development'
      && import.meta.env.VITE_MODO_DEMOSTRACION === 'true'
      ? { iniciarSesionDemostracion: almacen.iniciarSesionDemostracion }
      : {}),
    cerrarSesion: almacen.cerrarSesion,
    verificarSesion: almacen.verificarSesion,
    inicializarSesion: almacen.inicializarSesion,
    consultarUsuario: almacen.consultarUsuario,
    solicitarRecuperacionContrasena: almacen.solicitarRecuperacionContrasena,
    restablecerContrasena: almacen.restablecerContrasena,
    limpiarErrores: almacen.limpiarError,
    limpiarError: almacen.limpiarError,
  }
}
