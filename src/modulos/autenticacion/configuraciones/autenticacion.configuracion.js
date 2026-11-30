import { configuracionEntorno } from '@/aplicacion/configuracion/entorno'
import { validarRutaApi } from '@/servicios/api/solicitudes'

export const OPERACIONES_AUTENTICACION = Object.freeze([
  'iniciarSesion',
  'cerrarSesion',
  'consultarSesion',
  'consultarUsuario',
  'solicitarRecuperacionContrasena',
  'restablecerContrasena',
])

export const OPERACIONES_CONTEXTO_EMPRESARIAL = Object.freeze([
  'consultarEmpresasAutorizadas',
  'consultarSucursalesAutorizadas',
  'consultarContextoActivo',
  'seleccionarEmpresa',
  'seleccionarSucursal',
  'cambiarContextoEmpresarial',
])

export const ESTRATEGIAS_SESION = Object.freeze(['cookie', 'bearer'])

const camposSolicitudPredeterminados = Object.freeze({
  correo: 'email',
  contrasena: 'password',
  confirmacionContrasena: 'password_confirmation',
  token: 'token',
  empresaId: 'empresaId',
  sucursalId: 'sucursalId',
})

const tiposErrorConfigurables = new Set([
  'credencialesInvalidas', 'noAutenticado', 'accesoDenegado', 'sesionExpirada', 'proteccionCsrf',
])

function normalizarRuta(ruta, nombre) {
  if (ruta == null || ruta === '') return null
  try {
    return validarRutaApi(ruta)
  } catch {
    throw new TypeError(`La ruta ${nombre} debe ser relativa a la API y no puede incluir un origen externo.`)
  }
}

function validarUrlBase(url) {
  if (typeof url !== 'string' || !url.trim()) return ''
  const valor = url.trim()
  if (valor.startsWith('/') && !valor.startsWith('//') && !valor.includes('\\')) return valor.replace(/\/+$/, '') || '/'
  try {
    const analizada = new URL(valor)
    if (!['http:', 'https:'].includes(analizada.protocol) || analizada.username || analizada.password || analizada.search || analizada.hash) {
      throw new Error()
    }
    return analizada.href.replace(/\/$/, '')
  } catch {
    throw new TypeError('La URL base debe ser la URL HTTP(S) de la API y no incluir credenciales, consulta ni fragmento.')
  }
}

export function crearConfiguracionAutenticacion(entrada = {}) {
  if (!entrada || typeof entrada !== 'object' || Array.isArray(entrada)) {
    throw new TypeError('La configuración de autenticación debe ser un objeto.')
  }

  const rutasEntrada = entrada.rutas ?? {}
  if (!rutasEntrada || typeof rutasEntrada !== 'object' || Array.isArray(rutasEntrada)) {
    throw new TypeError('Las rutas de autenticación deben ser un objeto.')
  }
  const rutas = Object.fromEntries([...OPERACIONES_AUTENTICACION, ...OPERACIONES_CONTEXTO_EMPRESARIAL, 'csrf'].map((nombre) => [
    nombre,
    normalizarRuta(rutasEntrada[nombre], nombre),
  ]))

  const estrategiaSesion = entrada.estrategiaSesion ?? null
  if (estrategiaSesion !== null && !ESTRATEGIAS_SESION.includes(estrategiaSesion)) {
    throw new TypeError('La estrategia de sesión debe ser cookie, bearer o permanecer sin configurar.')
  }

  const camposSolicitud = { ...camposSolicitudPredeterminados, ...(entrada.camposSolicitud || {}) }
  for (const [campo, destino] of Object.entries(camposSolicitud)) {
    if (typeof destino !== 'string' || !/^[A-Za-z_][\w.]*$/.test(destino)) {
      throw new TypeError(`El mapeo del campo ${campo} no es válido.`)
    }
  }

  const codigosError = entrada.codigosError ?? {}
  if (!codigosError || typeof codigosError !== 'object' || Array.isArray(codigosError)) {
    throw new TypeError('Los códigos de error deben configurarse como un objeto.')
  }
  for (const tipo of Object.values(codigosError)) {
    if (!tiposErrorConfigurables.has(tipo)) throw new TypeError('La clasificación de error de autenticación no es válida.')
  }

  const enviarCredenciales = entrada.enviarCredenciales === true && estrategiaSesion === 'cookie'
  const protegerCSRF = entrada.protegerCSRF === true
  if (protegerCSRF && (estrategiaSesion !== 'cookie' || !enviarCredenciales || !rutas.csrf)) {
    throw new TypeError('La protección CSRF requiere cookies explícitas y una ruta CSRF relativa configurada.')
  }

  const obtenerTokenEnMemoria = entrada.obtenerTokenEnMemoria
  if (obtenerTokenEnMemoria !== undefined && typeof obtenerTokenEnMemoria !== 'function') {
    throw new TypeError('obtenerTokenEnMemoria debe ser una función cuando se configure Bearer.')
  }
  if (obtenerTokenEnMemoria && estrategiaSesion !== 'bearer') {
    throw new TypeError('El proveedor de credenciales en memoria solo corresponde a la estrategia Bearer.')
  }
  const limpiarTokenEnMemoria = entrada.limpiarTokenEnMemoria
  if (limpiarTokenEnMemoria !== undefined && typeof limpiarTokenEnMemoria !== 'function') {
    throw new TypeError('limpiarTokenEnMemoria debe ser una función cuando se configure Bearer.')
  }
  if (limpiarTokenEnMemoria && estrategiaSesion !== 'bearer') {
    throw new TypeError('La limpieza de credenciales en memoria solo corresponde a la estrategia Bearer.')
  }

  const adaptadores = entrada.adaptadores ?? {}
  if (!adaptadores || typeof adaptadores !== 'object' || Array.isArray(adaptadores)) {
    throw new TypeError('Los adaptadores de respuesta deben configurarse como un objeto.')
  }
  for (const adaptador of Object.values(adaptadores)) {
    if (typeof adaptador !== 'function') throw new TypeError('Cada adaptador de respuesta debe ser una función.')
  }

  return Object.freeze({
    urlBase: validarUrlBase(entrada.urlBase ?? configuracionEntorno.urlApi),
    rutas: Object.freeze(rutas),
    estrategiaSesion,
    protegerCSRF,
    enviarCredenciales,
    camposSolicitud: Object.freeze(camposSolicitud),
    codigosError: Object.freeze({ ...codigosError }),
    obtenerTokenEnMemoria,
    limpiarTokenEnMemoria,
    adaptadores: Object.freeze({ ...adaptadores }),
  })
}

export const autenticacionConfiguracion = crearConfiguracionAutenticacion()
