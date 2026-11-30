import { crearRespuestaSesionDemostracion } from './demostracion.sesion'
import {
  crearRespuestaContextoDemostracion,
  empresasDemostracion,
  sucursalesDeDemostracion,
} from './demostracion.contexto'
import { errorOperacionNoDisponible } from './demostracion.transporte'

function revisarCancelacion(opciones) {
  if (!opciones?.signal?.aborted) return
  const error = new Error('La operación de demostración fue cancelada.')
  error.name = 'AbortError'
  throw error
}

export function crearServicioDemostracion() {
  return Object.freeze({
    async iniciarSesionDemostracion(opciones) {
      revisarCancelacion(opciones)
      return crearRespuestaSesionDemostracion()
    },
    async consultarSesion(opciones) {
      revisarCancelacion(opciones)
      return { sesion: { autenticada: false } }
    },
    async consultarUsuario(opciones) {
      revisarCancelacion(opciones)
      return crearRespuestaSesionDemostracion().usuario
    },
    async consultarEmpresasAutorizadas(opciones) {
      revisarCancelacion(opciones)
      return [...empresasDemostracion]
    },
    async consultarSucursalesAutorizadas(empresaId, opciones) {
      revisarCancelacion(opciones)
      return sucursalesDeDemostracion(empresaId)
    },
    async consultarContextoActivo(opciones) {
      revisarCancelacion(opciones)
      return crearRespuestaContextoDemostracion()
    },
    async seleccionarEmpresa(empresaId, opciones) {
      revisarCancelacion(opciones)
      if (!empresasDemostracion.some((empresa) => empresa.id === empresaId)) throw errorOperacionNoDisponible()
      return crearRespuestaContextoDemostracion()
    },
    async seleccionarSucursal(empresaId, sucursalId, opciones) {
      revisarCancelacion(opciones)
      if (!sucursalesDeDemostracion(empresaId).some((sucursal) => sucursal.id === sucursalId)) throw errorOperacionNoDisponible()
      return crearRespuestaContextoDemostracion()
    },
    async cambiarContextoEmpresarial(empresaId, sucursalId, opciones) {
      revisarCancelacion(opciones)
      if (!empresasDemostracion.some((empresa) => empresa.id === empresaId)
        || (sucursalId != null && !sucursalesDeDemostracion(empresaId).some((sucursal) => sucursal.id === sucursalId))) {
        throw errorOperacionNoDisponible()
      }
      return crearRespuestaContextoDemostracion()
    },
    async cerrarSesion() {},
    async limpiarCredencialEnMemoria() {},
    async solicitarRecuperacionContrasena() { throw errorOperacionNoDisponible() },
    async restablecerContrasena() { throw errorOperacionNoDisponible() },
  })
}
