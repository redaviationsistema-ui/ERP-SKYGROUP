const CLAVES_POR_ESTADO = Object.freeze({
  400: ['solicitud', 'errores.api.solicitudIncorrecta'],
  401: ['autenticacion', 'errores.api.autenticacion'],
  403: ['acceso', 'errores.api.accesoDenegado'],
  404: ['recurso', 'errores.api.recursoNoEncontrado'],
  408: ['tiempo', 'errores.api.tiempoEspera'],
  409: ['conflicto', 'errores.api.conflicto'],
  419: ['sesion', 'errores.api.sesionExpirada'],
  422: ['validacion', 'errores.api.validacion'],
  429: ['limite', 'errores.api.demasiadasSolicitudes'],
  500: ['servidor', 'errores.api.errorServidor'],
  502: ['disponibilidad', 'errores.api.servicioNoDisponible'],
  503: ['disponibilidad', 'errores.api.servicioNoDisponible'],
  504: ['disponibilidad', 'errores.api.servicioNoDisponible'],
})

function obtenerIdentificadorSolicitud(cabeceras = {}) {
  const nombres = ['x-request-id', 'request-id', 'x-correlation-id', 'traceparent']
  for (const nombre of nombres) {
    const valor = cabeceras?.[nombre] ?? cabeceras?.[nombre.toUpperCase()]
    if (typeof valor === 'string' && valor.trim()) return valor.trim()
  }
  return null
}

function obtenerErroresCampos(datos) {
  const errores = datos?.errors
  if (!errores || typeof errores !== 'object' || Array.isArray(errores)) return {}
  return Object.fromEntries(Object.entries(errores).map(([campo, mensajes]) => [
    campo,
    Array.isArray(mensajes) ? mensajes.filter((mensaje) => typeof mensaje === 'string') : [String(mensajes)],
  ]))
}

function esCancelado(error) {
  return error?.code === 'ERR_CANCELED' || error?.name === 'CanceledError' || error?.name === 'AbortError'
}

function esTimeout(error) {
  return ['ECONNABORTED', 'ETIMEDOUT'].includes(error?.code)
}

/** Convierte errores Axios, Laravel, red y cancelación a una forma estable para la interfaz. */
export function normalizarErrorApi(error) {
  if (error?.api && typeof error.api === 'object' && typeof error.api.claveMensaje === 'string') return error.api

  const respuesta = error?.response
  const estado = Number.isInteger(respuesta?.status) ? respuesta.status : null
  const cancelado = esCancelado(error)
  const timeout = esTimeout(error)
  const errorDeConexion = !respuesta && (
    error?.isAxiosError === true ||
    error?.code === 'ERR_NETWORK' ||
    /network error|failed to fetch/i.test(String(error?.message || ''))
  )
  const [tipo, claveMensaje] = cancelado
    ? ['cancelacion', 'errores.api.cancelada']
    : timeout || estado === 408
      ? CLAVES_POR_ESTADO[408]
      : estado && CLAVES_POR_ESTADO[estado]
        ? CLAVES_POR_ESTADO[estado]
        : errorDeConexion
          ? ['conexion', 'errores.api.conexion']
          : ['inesperado', 'errores.api.inesperado']
  const metodo = String(error?.config?.method || '').toLowerCase()
  const lecturaSegura = ['get', 'head', 'options'].includes(metodo)
  const reintentable = !cancelado && lecturaSegura && (
    timeout || estado === 408 || estado === 429 || estado >= 500 || errorDeConexion
  )
  const datos = respuesta?.data

  return Object.freeze({
    tipo,
    estado,
    codigo: typeof datos?.code === 'string' || typeof datos?.code === 'number' ? datos.code : null,
    claveMensaje,
    mensajeServidor: typeof datos?.message === 'string' ? datos.message : null,
    erroresCampos: Object.freeze(obtenerErroresCampos(datos)),
    identificadorSolicitud: obtenerIdentificadorSolicitud(respuesta?.headers),
    cancelado,
    reintentable: Boolean(reintentable),
  })
}

export function obtenerIdentificadorDesdeRespuesta(respuesta) {
  return obtenerIdentificadorSolicitud(respuesta?.headers)
}

const CLAVES_PRESENTACION = new Set([
  ...Object.values(CLAVES_POR_ESTADO).map(([, clave]) => clave),
  'errores.api.credencialesInvalidas',
  'errores.api.conexion',
  'errores.api.inesperado',
])

export function obtenerClaveMensajeErrorApi(error) {
  const normalizado = typeof error?.claveMensaje === 'string' ? error : normalizarErrorApi(error)
  if (normalizado.cancelado || normalizado.claveMensaje === 'errores.api.cancelada') return null
  return CLAVES_PRESENTACION.has(normalizado.claveMensaje) ? normalizado.claveMensaje : 'errores.api.inesperado'
}
