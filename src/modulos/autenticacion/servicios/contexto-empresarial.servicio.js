function validarServicio(sesion) {
  if (!sesion || typeof sesion !== 'object') throw new TypeError('El servicio de sesión es obligatorio.')
}

/** Adapta las operaciones contextuales del servicio de sesión sin crear otro cliente HTTP. */
export function crearServicioContextoEmpresarial(sesion) {
  validarServicio(sesion)
  const operaciones = [
    'consultarEmpresasAutorizadas',
    'consultarSucursalesAutorizadas',
    'consultarContextoActivo',
    'seleccionarEmpresa',
    'seleccionarSucursal',
    'cambiarContextoEmpresarial',
  ]
  return Object.freeze(Object.fromEntries(operaciones.map((operacion) => [
    operacion,
    (...argumentos) => {
      if (typeof sesion[operacion] !== 'function') {
        const error = new Error('La operación de contexto empresarial no está configurada.')
        error.api = { tipo: 'configuracion', estado: null, claveMensaje: 'errores.api.inesperado' }
        return Promise.reject(error)
      }
      return sesion[operacion](...argumentos)
    },
  ])))
}
