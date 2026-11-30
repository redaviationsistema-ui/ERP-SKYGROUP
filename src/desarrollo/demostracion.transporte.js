/** No existe adaptador HTTP: las operaciones sin datos locales fallan cerradas. */
export function errorOperacionNoDisponible() {
  const error = new Error('Esta operación no está disponible en el modo demostración local.')
  error.name = 'OperacionDemostracionNoDisponibleError'
  error.api = Object.freeze({
    tipo: 'configuracion', estado: null, claveMensaje: 'autenticacion.operacionDemostracionNoDisponible',
    cancelado: false, reintentable: false,
  })
  return error
}
