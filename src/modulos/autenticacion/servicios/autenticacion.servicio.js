import { clienteApi } from '@/servicios/api/cliente'
import { normalizarErrorApi } from '@/servicios/api/errores'
import { validarRutaApi } from '@/servicios/api/solicitudes'
import {
  CredencialesInicioSesionSchema,
  ErrorContratoAutenticacion,
  IdentidadRespuestaSchema,
  RespuestaAutenticacionSchema,
  RespuestaSesionSchema,
  RestablecimientoContrasenaSchema,
  SolicitudRecuperacionContrasenaSchema,
  esIdentificadorAutenticacion,
  validarContratoAutenticacion,
} from '../contratos/autenticacion.contratos'
import {
  autenticacionConfiguracion,
  OPERACIONES_AUTENTICACION,
  OPERACIONES_CONTEXTO_EMPRESARIAL,
} from '../configuraciones/autenticacion.configuracion'
import {
  ContextoConfirmadoSchema,
  ListaEmpresasAutorizadasSchema,
  ListaSucursalesAutorizadasSchema,
} from '../contratos/contexto-empresarial.contratos'

const MENSAJE_OPERACION_SEGURA = 'No fue posible completar la operación de autenticación.'
const RUTAS_PUBLICAS_SIN_TOKEN = new Set(['iniciarSesion', 'solicitarRecuperacionContrasena', 'restablecerContrasena'])
const CLAVES_MENSAJE = Object.freeze({
  credencialesInvalidas: 'errores.api.credencialesInvalidas',
  noAutenticado: 'errores.api.autenticacion',
  accesoDenegado: 'errores.api.accesoDenegado',
  sesionExpirada: 'errores.api.sesionExpirada',
  proteccionCsrf: 'errores.api.sesionExpirada',
})

export class ErrorServicioAutenticacion extends Error {
  constructor(tipo, opciones = {}) {
    super(MENSAJE_OPERACION_SEGURA)
    this.name = 'ErrorServicioAutenticacion'
    this.tipo = tipo
    this.api = opciones.api ?? Object.freeze({
      tipo,
      estado: null,
      codigo: null,
      claveMensaje: opciones.claveMensaje ?? 'errores.api.inesperado',
      mensajeServidor: null,
      erroresCampos: Object.freeze({}),
      identificadorSolicitud: null,
      cancelado: false,
      reintentable: false,
    })
  }
}

function clasificarError(errorApi, configuracion) {
  const codigo = errorApi.codigo == null ? null : String(errorApi.codigo)
  const configurado = codigo === null ? undefined : configuracion.codigosError[codigo]
  if (configurado) return configurado
  if (errorApi.estado === 401) return 'noAutenticado'
  if (errorApi.estado === 403) return 'accesoDenegado'
  if (errorApi.estado === 419) return 'sesionExpirada'
  return errorApi.tipo
}

function escaparExpresion(valor) {
  return valor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function ocultarSecretos(mensaje, secretos) {
  let resultado = mensaje
  for (const secreto of secretos) {
    if (typeof secreto !== 'string' || !secreto) continue
    resultado = resultado.replace(new RegExp(escaparExpresion(secreto), 'gi'), '[dato protegido]')
  }
  return resultado
}

function errorSeguro(causa, configuracion, secretos = []) {
  if (causa instanceof ErrorContratoAutenticacion || causa instanceof ErrorServicioAutenticacion) return causa

  const normalizado = causa?.api && typeof causa.api === 'object'
    ? causa.api
    : normalizarErrorApi(causa)
  const tipo = clasificarError(normalizado, configuracion)
  const claveMensaje = CLAVES_MENSAJE[tipo] ?? normalizado.claveMensaje ?? 'errores.api.inesperado'
  const erroresCampos = Object.fromEntries(Object.entries(normalizado.erroresCampos ?? {})
    .filter(([campo]) => !/(?:password|contrasena|token|secret|credential|clave)/i.test(campo))
    .map(([campo, mensajes]) => [
    campo,
    mensajes.map((mensaje) => ocultarSecretos(mensaje, secretos)),
  ]))
  const api = Object.freeze({
    tipo,
    estado: normalizado.estado ?? null,
    codigo: null,
    claveMensaje,
    mensajeServidor: null,
    erroresCampos: Object.freeze(erroresCampos),
    identificadorSolicitud: normalizado.identificadorSolicitud ?? null,
    cancelado: normalizado.cancelado === true,
    reintentable: false,
  })
  return new ErrorServicioAutenticacion(tipo, { api })
}

function validarConfiguracionServicio(configuracion) {
  if (!configuracion.urlBase) throw new ErrorServicioAutenticacion('configuracion')
  if (configuracion.urlBase !== clienteApi.defaults.baseURL) throw new ErrorServicioAutenticacion('configuracion')
}

function validarRutaConfigurada(configuracion, operacion) {
  const ruta = configuracion.rutas[operacion]
  if ((!OPERACIONES_AUTENTICACION.includes(operacion)
    && !OPERACIONES_CONTEXTO_EMPRESARIAL.includes(operacion) && operacion !== 'csrf') || !ruta) {
    throw new ErrorServicioAutenticacion('configuracion')
  }
  try {
    return validarRutaApi(ruta)
  } catch {
    throw new ErrorServicioAutenticacion('configuracion')
  }
}

function serializarCampos(datos, nombres, configuracion) {
  return Object.fromEntries(nombres.map((nombre) => [configuracion.camposSolicitud[nombre], datos[nombre]]))
}

function validarOpcionesHttp(opciones = {}) {
  if (!opciones || typeof opciones !== 'object' || Array.isArray(opciones)) {
    throw new TypeError('Las opciones HTTP de autenticación deben ser un objeto.')
  }
  const permitidas = {}
  if (opciones.signal !== undefined) {
    if (!opciones.signal || typeof opciones.signal.aborted !== 'boolean') throw new TypeError('La señal de cancelación no es válida.')
    permitidas.signal = opciones.signal
  }
  if (opciones.timeout !== undefined) {
    if (!Number.isFinite(opciones.timeout) || opciones.timeout <= 0) throw new TypeError('El timeout debe ser positivo.')
    permitidas.timeout = opciones.timeout
  }
  if (opciones.params !== undefined) {
    if (!opciones.params || typeof opciones.params !== 'object' || Array.isArray(opciones.params)
      || Object.keys(opciones.params).some((clave) => !['empresaId', 'sucursalId'].includes(clave)
        || !esIdentificadorAutenticacion(opciones.params[clave]))) {
      throw new TypeError('Los parámetros de contexto empresarial no son válidos.')
    }
    permitidas.params = { ...opciones.params }
  }
  return permitidas
}

export function crearServicioAutenticacion(configuracion = autenticacionConfiguracion) {
  if (!configuracion || typeof configuracion !== 'object') throw new TypeError('Se requiere una configuración de autenticación.')
  let tokenBearerEnMemoria = null

  async function limpiarCredencialEnMemoria() {
    tokenBearerEnMemoria = null
    try {
      await configuracion.limpiarTokenEnMemoria?.()
      return true
    } catch {
      return false
    }
  }

  async function solicitar(operacion, metodo, datos, opciones = {}, secretos = []) {
    validarConfiguracionServicio(configuracion)
    const ruta = validarRutaConfigurada(configuracion, operacion)
    const http = validarOpcionesHttp(opciones)
    const withCredentials = configuracion.estrategiaSesion === 'cookie' && configuracion.enviarCredenciales === true

    try {
      if (configuracion.protegerCSRF && metodo !== 'get') {
        const rutaCsrf = validarRutaConfigurada(configuracion, 'csrf')
        await clienteApi.request({ ...http, method: 'get', url: rutaCsrf, baseURL: configuracion.urlBase, withCredentials })
      }

      const headers = {}
      if (configuracion.estrategiaSesion === 'bearer' && !RUTAS_PUBLICAS_SIN_TOKEN.has(operacion)) {
        if (!configuracion.obtenerTokenEnMemoria) throw new ErrorServicioAutenticacion('configuracion')
        const token = tokenBearerEnMemoria ?? await configuracion.obtenerTokenEnMemoria?.()
        if (typeof token !== 'string' || !token || /[\r\n]/.test(token)) throw new ErrorServicioAutenticacion('noAutenticado')
        headers.Authorization = `Bearer ${token}`
      }

      return await clienteApi.request({
        ...http,
        method: metodo,
        url: ruta,
        baseURL: configuracion.urlBase,
        withCredentials,
        __erpSolicitudIgnorada: ['iniciarSesion', 'cerrarSesion', 'consultarSesion', 'solicitarRecuperacionContrasena', 'restablecerContrasena'].includes(operacion),
        __erpAlcanceSolicitud: 'sesion',
        __erpNotificar401: !['iniciarSesion', 'cerrarSesion', 'consultarSesion', 'solicitarRecuperacionContrasena', 'restablecerContrasena'].includes(operacion),
        ...(Object.keys(headers).length ? { headers } : {}),
        ...(datos === undefined ? {} : { data: datos }),
      })
    } catch (causa) {
      throw errorSeguro(causa, configuracion, secretos)
    }
  }

  async function adaptar(nombre, cuerpo) {
    const adaptador = configuracion.adaptadores[nombre]
    try {
      return adaptador ? await adaptador(cuerpo) : cuerpo
    } catch {
      throw new ErrorContratoAutenticacion(nombre)
    }
  }

  async function iniciarSesion(entrada, opciones) {
    const credenciales = validarContratoAutenticacion(CredencialesInicioSesionSchema, entrada, 'credenciales')
    const cuerpo = serializarCampos(credenciales, ['correo', 'contrasena'], configuracion)
    const respuesta = await solicitar('iniciarSesion', 'post', cuerpo, opciones, [credenciales.correo, credenciales.contrasena])
    if (opciones?.signal?.aborted) {
      const error = new Error('La operación de autenticación fue cancelada.')
      error.name = 'AbortError'
      throw error
    }
    const adaptada = await adaptar('autenticacion', respuesta.data)
    if (opciones?.signal?.aborted) {
      const error = new Error('La operación de autenticación fue cancelada.')
      error.name = 'AbortError'
      throw error
    }
    const resultado = validarContratoAutenticacion(RespuestaAutenticacionSchema, adaptada, 'autenticacion')
    if (configuracion.estrategiaSesion === 'bearer') {
      const token = resultado.credencial ?? await configuracion.obtenerTokenEnMemoria?.()
      if (typeof token !== 'string' || !token || /[\r\n]/.test(token)) {
        throw new ErrorContratoAutenticacion('credencialBearer')
      }
      if (opciones?.signal?.aborted) {
        const error = new Error('La operación de autenticación fue cancelada.')
        error.name = 'AbortError'
        throw error
      }
      tokenBearerEnMemoria = resultado.credencial ?? null
      return { usuario: resultado.usuario, sesion: resultado.sesion }
    }
    return resultado
  }

  async function cerrarSesion(opciones) {
    try {
      await solicitar('cerrarSesion', 'post', undefined, opciones)
      return Object.freeze({ cerrada: true })
    } finally {
      await limpiarCredencialEnMemoria()
    }
  }

  async function consultarSesion(opciones) {
    const respuesta = await solicitar('consultarSesion', 'get', undefined, opciones)
    const adaptada = await adaptar('sesion', respuesta.data)
    return validarContratoAutenticacion(RespuestaSesionSchema, adaptada, 'sesion')
  }

  async function consultarUsuario(opciones) {
    const respuesta = await solicitar('consultarUsuario', 'get', undefined, opciones)
    const adaptada = await adaptar('usuario', respuesta.data)
    return validarContratoAutenticacion(IdentidadRespuestaSchema, { usuario: adaptada?.usuario ?? adaptada?.data ?? adaptada }, 'usuario').usuario
  }

  async function solicitarRecuperacionContrasena(entrada, opciones) {
    const solicitud = validarContratoAutenticacion(SolicitudRecuperacionContrasenaSchema, entrada, 'recuperacion')
    const cuerpo = serializarCampos(solicitud, ['correo'], configuracion)
    await solicitar('solicitarRecuperacionContrasena', 'post', cuerpo, opciones)
    return Object.freeze({ solicitada: true })
  }

  async function restablecerContrasena(entrada, opciones) {
    const solicitud = validarContratoAutenticacion(RestablecimientoContrasenaSchema, entrada, 'restablecimiento')
    const cuerpo = serializarCampos(solicitud, ['correo', 'token', 'contrasena', 'confirmacionContrasena'], configuracion)
    await solicitar('restablecerContrasena', 'post', cuerpo, opciones, [solicitud.correo, solicitud.token, solicitud.contrasena, solicitud.confirmacionContrasena])
    return Object.freeze({ restablecida: true })
  }

  function validarIdentificadorContexto(valor, parte) {
    if (!esIdentificadorAutenticacion(valor)) throw new ErrorContratoAutenticacion(parte)
    return valor
  }

  async function consultarEmpresasAutorizadas(opciones) {
    const respuesta = await solicitar('consultarEmpresasAutorizadas', 'get', undefined, opciones)
    const adaptada = await adaptar('empresas', respuesta.data)
    const empresas = Array.isArray(adaptada) ? adaptada : adaptada?.empresas ?? adaptada?.data?.empresas
    const validada = ListaEmpresasAutorizadasSchema.safeParse({ empresas })
    if (!validada.success) throw new ErrorContratoAutenticacion('empresas')
    return validada.data.empresas
  }

  async function consultarSucursalesAutorizadas(empresaId, opciones = {}) {
    validarIdentificadorContexto(empresaId, 'empresaId')
    const respuesta = await solicitar('consultarSucursalesAutorizadas', 'get', undefined, {
      ...opciones,
      params: { ...(opciones.params ?? {}), empresaId },
    })
    const adaptada = await adaptar('sucursales', respuesta.data)
    const sucursales = Array.isArray(adaptada) ? adaptada : adaptada?.sucursales ?? adaptada?.data?.sucursales
    const validada = ListaSucursalesAutorizadasSchema.safeParse({ sucursales })
    if (!validada.success || validada.data.sucursales.some((sucursal) => String(sucursal.empresaId) !== String(empresaId))) {
      throw new ErrorContratoAutenticacion('sucursales')
    }
    return validada.data.sucursales
  }

  async function consultarContextoActivo(opciones) {
    const respuesta = await solicitar('consultarContextoActivo', 'get', undefined, opciones)
    const adaptada = await adaptar('contextoEmpresarial', respuesta.data)
    const validada = ContextoConfirmadoSchema.safeParse(adaptada?.contexto ? adaptada : { contexto: adaptada })
    if (!validada.success) throw new ErrorContratoAutenticacion('contextoEmpresarial')
    return validada.data
  }

  async function enviarSeleccionContexto(operacion, empresaId, sucursalId, opciones) {
    validarIdentificadorContexto(empresaId, 'empresaId')
    if (sucursalId !== null && sucursalId !== undefined) validarIdentificadorContexto(sucursalId, 'sucursalId')
    const nombres = sucursalId === null || sucursalId === undefined ? ['empresaId'] : ['empresaId', 'sucursalId']
    const entrada = { empresaId, ...(sucursalId === null || sucursalId === undefined ? {} : { sucursalId }) }
    const cuerpo = serializarCampos(entrada, nombres, configuracion)
    const respuesta = await solicitar(operacion, 'post', cuerpo, opciones)
    const adaptada = await adaptar('contextoEmpresarial', respuesta.data)
    const validada = ContextoConfirmadoSchema.safeParse(adaptada?.contexto ? adaptada : { contexto: adaptada })
    if (!validada.success) throw new ErrorContratoAutenticacion('contextoEmpresarial')
    return validada.data
  }

  const seleccionarEmpresa = (empresaId, opciones) => enviarSeleccionContexto('seleccionarEmpresa', empresaId, null, opciones)
  const seleccionarSucursal = (empresaId, sucursalId, opciones) => enviarSeleccionContexto('seleccionarSucursal', empresaId, sucursalId, opciones)
  const cambiarContextoEmpresarial = (empresaId, sucursalId, opciones) => enviarSeleccionContexto('cambiarContextoEmpresarial', empresaId, sucursalId, opciones)

  return Object.freeze({
    iniciarSesion,
    cerrarSesion,
    consultarSesion,
    consultarUsuario,
    solicitarRecuperacionContrasena,
    restablecerContrasena,
    consultarEmpresasAutorizadas,
    consultarSucursalesAutorizadas,
    consultarContextoActivo,
    seleccionarEmpresa,
    seleccionarSucursal,
    cambiarContextoEmpresarial,
    limpiarCredencialEnMemoria,
  })
}

const servicioAutenticacion = crearServicioAutenticacion()

export const iniciarSesion = (...argumentos) => servicioAutenticacion.iniciarSesion(...argumentos)
export const cerrarSesion = (...argumentos) => servicioAutenticacion.cerrarSesion(...argumentos)
export const consultarSesion = (...argumentos) => servicioAutenticacion.consultarSesion(...argumentos)
export const consultarUsuario = (...argumentos) => servicioAutenticacion.consultarUsuario(...argumentos)
export const solicitarRecuperacionContrasena = (...argumentos) => servicioAutenticacion.solicitarRecuperacionContrasena(...argumentos)
export const restablecerContrasena = (...argumentos) => servicioAutenticacion.restablecerContrasena(...argumentos)
export const limpiarCredencialEnMemoria = (...argumentos) => servicioAutenticacion.limpiarCredencialEnMemoria(...argumentos)
export const consultarEmpresasAutorizadas = (...argumentos) => servicioAutenticacion.consultarEmpresasAutorizadas(...argumentos)
export const consultarSucursalesAutorizadas = (...argumentos) => servicioAutenticacion.consultarSucursalesAutorizadas(...argumentos)
export const consultarContextoActivo = (...argumentos) => servicioAutenticacion.consultarContextoActivo(...argumentos)
export const seleccionarEmpresa = (...argumentos) => servicioAutenticacion.seleccionarEmpresa(...argumentos)
export const seleccionarSucursal = (...argumentos) => servicioAutenticacion.seleccionarSucursal(...argumentos)
export const cambiarContextoEmpresarial = (...argumentos) => servicioAutenticacion.cambiarContextoEmpresarial(...argumentos)
