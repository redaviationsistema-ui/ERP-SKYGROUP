let generacionSesion = 0
let generacionContexto = 0
let usuarioActualId = null
let sesionActiva = false
let sesionControlada = false
let empresaActualId = null
let sucursalActualId = null
let cambioContextoPendiente = false
let salidaForzosaPendiente = false
let transporteDemostracionActivo = false
let manejador401
const solicitudes = new Set()
const observadores = new Set()

function mismoId(a, b) {
  return a === b || (a !== null && a !== undefined && b !== null && b !== undefined && String(a) === String(b))
}

function avisarCambio(motivo) {
  for (const observar of [...observadores]) observar(motivo)
}

function invalidarSolicitudes({ sesion = false, contexto = false } = {}) {
  for (const solicitud of [...solicitudes]) {
    const afecta = sesion || (contexto && solicitud.alcance === 'contexto')
    if (!afecta) continue
    solicitud.vigente = false
    solicitud.alInvalidar?.()
    if (solicitud.tipo === 'lectura') {
      solicitud.controlador.abort()
      solicitud.cancelar?.()
    }
  }
}

export function capturarContextoSolicitud(alcance = 'contexto') {
  return Object.freeze({
    generacionSesion,
    generacionContexto,
    usuarioId: usuarioActualId,
    empresaId: alcance === 'contexto' ? empresaActualId : null,
    sucursalId: alcance === 'contexto' ? sucursalActualId : null,
    alcance,
  })
}

export function solicitudSigueVigente(marca) {
  return Boolean(marca)
    && marca.generacionSesion === generacionSesion
    && (marca.alcance !== 'contexto' || (
      marca.generacionContexto === generacionContexto
      && mismoId(marca.empresaId, empresaActualId)
      && mismoId(marca.sucursalId, sucursalActualId)
      && !cambioContextoPendiente
    ))
}

export function registrarSolicitudContextual(senal, {
  tipo = 'lectura',
  alcance = 'contexto',
  alInvalidar,
  cancelar,
} = {}) {
  const controlador = new AbortController()
  const solicitud = {
    marca: capturarContextoSolicitud(alcance),
    tipo,
    alcance,
    controlador,
    vigente: true,
    alInvalidar,
    cancelar,
  }
  solicitudes.add(solicitud)
  let retirarSenal
  if (senal) {
    if (senal.aborted) controlador.abort(senal.reason)
    else {
      const cancelar = () => controlador.abort(senal.reason)
      senal.addEventListener('abort', cancelar, { once: true })
      retirarSenal = () => senal.removeEventListener('abort', cancelar)
    }
  }
  return {
    marca: solicitud.marca,
    signal: controlador.signal,
    sigueVigente: () => solicitud.vigente && solicitudSigueVigente(solicitud.marca),
    cerrar() {
      retirarSenal?.()
      solicitudes.delete(solicitud)
    },
  }
}

export function establecerSesionSolicitud(usuarioId) {
  sesionControlada = true
  usuarioActualId = usuarioId ?? null
  sesionActiva = true
  generacionSesion += 1
  generacionContexto += 1
  empresaActualId = null
  sucursalActualId = null
  cambioContextoPendiente = false
  salidaForzosaPendiente = false
  invalidarSolicitudes({ sesion: true })
  avisarCambio('sesion')
}

export function invalidarSesionSolicitud() {
  sesionControlada = true
  usuarioActualId = null
  sesionActiva = false
  generacionSesion += 1
  generacionContexto += 1
  empresaActualId = null
  sucursalActualId = null
  cambioContextoPendiente = false
  salidaForzosaPendiente = true
  invalidarSolicitudes({ sesion: true })
  avisarCambio('sesion')
}

export function actualizarIdentidadSolicitud(usuarioId) {
  if (!sesionActiva || !mismoId(usuarioActualId, usuarioId)) return false
  generacionSesion += 1
  invalidarSolicitudes({ sesion: true })
  avisarCambio('identidad')
  return true
}

export function iniciarCambioContextoSolicitud() {
  if (!sesionActiva || cambioContextoPendiente) return false
  if ([...solicitudes].some((solicitud) => solicitud.tipo === 'escritura' && solicitud.vigente)) return false
  cambioContextoPendiente = true
  generacionContexto += 1
  invalidarSolicitudes({ contexto: true })
  avisarCambio('cambio-iniciado')
  return true
}

export function confirmarContextoSolicitud({ empresaId, sucursalId = null }) {
  empresaActualId = empresaId ?? null
  sucursalActualId = sucursalId ?? null
  cambioContextoPendiente = false
  generacionContexto += 1
  invalidarSolicitudes({ contexto: true })
  avisarCambio('contexto')
}

export function invalidarContextoSolicitud() {
  empresaActualId = null
  sucursalActualId = null
  cambioContextoPendiente = false
  generacionContexto += 1
  invalidarSolicitudes({ contexto: true })
  avisarCambio('contexto')
}

export function contextoEnCambioSolicitud() {
  return cambioContextoPendiente
}

export function salidaForzosaSolicitud() {
  return salidaForzosaPendiente
}

export function puedeIniciarEscrituraSolicitud(alcance = 'contexto') {
  if (sesionControlada && !sesionActiva) return false
  if (cambioContextoPendiente) return false
  if (alcance === 'contexto' && sesionActiva && (empresaActualId === null || empresaActualId === undefined)) return false
  return true
}

export function puedeIniciarSolicitudContextual(alcance = 'contexto') {
  if (!sesionControlada) return true
  if (!sesionActiva || cambioContextoPendiente) return false
  if (alcance === 'contexto' && (empresaActualId === null || empresaActualId === undefined)) return false
  return true
}

export function registrarObservadorSolicitudes(observar) {
  if (typeof observar !== 'function') throw new TypeError('El observador debe ser una función.')
  observadores.add(observar)
  return () => observadores.delete(observar)
}

export function registrarManejadorRespuesta401(manejar) {
  manejador401 = typeof manejar === 'function' ? manejar : undefined
  return () => { if (manejador401 === manejar) manejador401 = undefined }
}

export function registrarSolicitudAxios(configuracion) {
  if (transporteDemostracionActivo) {
    const error = new Error('El transporte HTTP está bloqueado durante la sesión de demostración.')
    error.name = 'TransporteDemostracionBloqueadoError'
    error.api = Object.freeze({ tipo: 'configuracion', estado: null, claveMensaje: 'autenticacion.transporteDemostracionBloqueado', cancelado: false, reintentable: false })
    throw error
  }
  if (configuracion.__erpSolicitudIgnorada || configuracion.__erpMarcaSolicitud) return configuracion
  // Antes de que la aplicación verifique una sesión no hay identidad ni contexto
  // que asociar; conservar intacta la configuración de Axios en ese estado.
  if (!sesionControlada) return configuracion
  const alcance = configuracion.__erpAlcanceSolicitud === 'sesion' ? 'sesion' : 'contexto'
  if (!puedeIniciarSolicitudContextual(alcance)) {
    const error = new Error('La sesión o el contexto empresarial no está confirmado.')
    error.name = 'ContextoSolicitudNoDisponibleError'
    error.api = Object.freeze({ tipo: 'autorizacion', estado: 403, claveMensaje: 'errores.api.accesoDenegado', cancelado: false, reintentable: false })
    throw error
  }
  const metodo = String(configuracion.method || 'get').toLowerCase()
  const tipo = ['get', 'head', 'options'].includes(metodo) ? 'lectura' : 'escritura'
  const registro = registrarSolicitudContextual(configuracion.signal, { tipo, alcance })
  configuracion.signal = registro.signal
  configuracion.__erpMarcaSolicitud = registro
  configuracion.__erpNotificar401 = configuracion.__erpNotificar401 !== false
  return configuracion
}

/** Activa el cerrojo de red exclusivamente mientras el almacén mantiene una sesión local. */
export function establecerTransporteDemostracion(activo) {
  transporteDemostracionActivo = activo === true
}

export function transporteDemostracionBloqueado() {
  return transporteDemostracionActivo
}

export function finalizarSolicitudAxios(configuracion, error) {
  const registro = configuracion?.__erpMarcaSolicitud
  if (!registro) return { vigente: true }
  const vigente = registro.sigueVigente()
  if (error?.response?.status === 401 && vigente && configuracion.__erpNotificar401) {
    manejador401?.(registro.marca)
  }
  registro.cerrar()
  configuracion.__erpMarcaSolicitud = null
  return { vigente }
}

export function crearErrorRespuestaObsoleta() {
  const error = new Error('La respuesta pertenece a una sesión o contexto empresarial anterior.')
  error.name = 'RespuestaObsoletaError'
  error.api = Object.freeze({ tipo: 'cancelacion', estado: null, claveMensaje: 'errores.api.cancelada', cancelado: true, reintentable: false })
  return error
}

export function obtenerEstadoGestorSolicitudes() {
  return Object.freeze({
    generacionSesion,
    generacionContexto,
    usuarioId: usuarioActualId,
    sesionActiva,
    empresaId: empresaActualId,
    sucursalId: sucursalActualId,
    cambioContextoPendiente,
    escriturasPendientes: [...solicitudes].filter((solicitud) => solicitud.tipo === 'escritura' && solicitud.vigente).length,
  })
}
