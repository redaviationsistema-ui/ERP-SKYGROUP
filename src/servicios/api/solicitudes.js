import { clienteApi } from './cliente'

const CABECERAS_PERMITIDAS = new Set(['accept', 'content-type', 'x-request-id'])
const OPCIONES_PERMITIDAS = new Set([
  'params', 'signal', 'timeout', 'responseType', 'headers', 'onUploadProgress', 'onDownloadProgress',
])

function validarRutaApi(ruta) {
  if (typeof ruta !== 'string' || !ruta.trim()) throw new TypeError('La ruta de API debe ser una cadena no vacía.')
  const valor = ruta.trim()
  if (/^[a-z][a-z\d+.-]*:/i.test(valor) || valueIsProtocolRelative(valor) || valor.includes('\\')) {
    throw new TypeError('Las solicitudes empresariales solo admiten rutas de la API configurada.')
  }
  let rutaDecodificada
  try {
    rutaDecodificada = decodeURIComponent(valor)
  } catch {
    throw new TypeError('La ruta de API contiene codificación no válida.')
  }
  if (rutaDecodificada.split(/[/?#]/).includes('..')) throw new TypeError('La ruta de API no puede salir de su prefijo configurado.')
  return valor.replace(/^\/+/, '')
}

function valueIsProtocolRelative(valor) {
  return valor.startsWith('//')
}

function filtrarConfiguracion(opciones = {}) {
  const resultado = {}
  for (const [clave, valor] of Object.entries(opciones || {})) {
    if (!OPCIONES_PERMITIDAS.has(clave)) continue
    if (clave === 'headers') {
      resultado.headers = Object.fromEntries(Object.entries(valor || {}).filter(([nombre]) => CABECERAS_PERMITIDAS.has(nombre.toLowerCase())))
    } else {
      resultado[clave] = valor
    }
  }
  resultado.withCredentials = false
  return resultado
}

function solicitar(metodo, ruta, datos, opciones = {}) {
  return clienteApi.request({
    ...filtrarConfiguracion(opciones),
    url: validarRutaApi(ruta),
    method: metodo,
    ...(datos === undefined ? {} : { data: datos }),
  })
}

/** Ejecuta GET y conserva el objeto Axios completo (datos, estado y cabeceras). */
export function obtener(ruta, opciones) {
  return solicitar('get', ruta, undefined, opciones)
}

/** Ejecuta POST sin transformar el cuerpo recibido. */
export function crear(ruta, datos, opciones) {
  return solicitar('post', ruta, datos, opciones)
}

/** Ejecuta PUT sin reintentos automáticos. */
export function actualizar(ruta, datos, opciones) {
  return solicitar('put', ruta, datos, opciones)
}

/** Ejecuta PATCH sin reintentos automáticos. */
export function actualizarParcial(ruta, datos, opciones) {
  return solicitar('patch', ruta, datos, opciones)
}

/** Ejecuta DELETE y conserva la respuesta HTTP, incluso si es 204. */
export function eliminar(ruta, opciones) {
  return solicitar('delete', ruta, undefined, opciones)
}

/** Solicita un archivo como Blob; el consumidor recibe la respuesta Axios completa. */
export function descargarArchivo(ruta, opciones = {}) {
  return solicitar('get', ruta, undefined, { ...opciones, responseType: 'blob' })
}

/** Envía FormData sin fijar Content-Type, para que el cliente HTTP añada el límite multipart. */
export function enviarFormulario(ruta, formulario, opciones) {
  if (typeof FormData === 'undefined' || !(formulario instanceof FormData)) {
    throw new TypeError('enviarFormulario requiere una instancia de FormData.')
  }
  return solicitar('post', ruta, formulario, opciones)
}

export { validarRutaApi }
