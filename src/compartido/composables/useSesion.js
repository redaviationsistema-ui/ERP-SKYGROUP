import { storeToRefs } from 'pinia'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'

/** Expone identidad y estado de sesión sin crear otra instancia del almacén. */
export function useSesion() {
  const almacen = useAlmacenSesion()
  const {
    usuarioActual,
    estado,
    inicializado,
    operacionEnCurso,
    error,
    cierreRemotoConfirmado,
    estaAutenticado,
    estaInicializado,
    estaVerificando,
    estaAutenticando,
    estaCerrandoSesion,
    nombreUsuario,
    correoUsuario,
    roles,
    permisos,
    empresasAutorizadas,
    sucursalesAutorizadas,
    contextoEmpresarial,
    existeContextoEmpresarial,
    contextoEnCambio,
    expiraEn,
    modoDemostracionActivo,
  } = storeToRefs(almacen)

  return {
    usuarioActual,
    estado,
    inicializado,
    operacionEnCurso,
    error,
    cierreRemotoConfirmado,
    estaAutenticado,
    estaInicializado,
    estaVerificando,
    estaAutenticando,
    estaCerrandoSesion,
    nombreUsuario,
    correoUsuario,
    roles,
    permisos,
    empresasAutorizadas,
    sucursalesAutorizadas,
    contextoEmpresarial,
    existeContextoEmpresarial,
    contextoEnCambio,
    expiraEn,
    modoDemostracionActivo,
    verificarSesion: almacen.verificarSesion,
    inicializarSesion: almacen.inicializarSesion,
    limpiarError: almacen.limpiarError,
  }
}
