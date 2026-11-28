const TIEMPO_ESPERA_PREDETERMINADO = 30_000

function normalizarUrlApi(valor) {
  if (typeof valor !== 'string' || !valor.trim()) return { url: '', error: null }
  const entrada = valor.trim()

  if (entrada.startsWith('/') && !entrada.startsWith('//') && !entrada.includes('\\')) {
    let rutaDecodificada
    try {
      rutaDecodificada = decodeURIComponent(entrada)
    } catch {
      return { url: '', error: 'La ruta base de la API contiene codificación no válida.' }
    }
    const segmentos = rutaDecodificada.split(/[/?#]/)
    if (entrada.includes('?') || entrada.includes('#')) {
      return { url: '', error: 'La ruta base de la API no puede incluir consulta ni fragmento.' }
    }
    if (segmentos.some((segmento) => segmento === '.' || segmento === '..')) {
      return { url: '', error: 'La ruta base de la API no puede contener segmentos relativos.' }
    }
    return { url: entrada.replace(/\/+$/, '') || '/', error: null }
  }

  try {
    const url = new URL(entrada)
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
      return { url: '', error: 'La URL de la API debe usar HTTP o HTTPS y no incluir credenciales.' }
    }
    if (url.search || url.hash) {
      return { url: '', error: 'La URL base de la API no puede incluir consulta ni fragmento.' }
    }
    url.pathname = url.pathname.replace(/\/+$/, '') || '/'
    return { url: url.href.replace(/\/$/, ''), error: null }
  } catch {
    return { url: '', error: 'La URL de la API debe ser absoluta o una ruta local autorizada.' }
  }
}

/** Valida la configuración pública de ejecución sin introducir valores secretos ni iniciar solicitudes. */
export function leerConfiguracionEntorno(variables = import.meta.env) {
  const errores = []
  const { url, error: errorUrl } = normalizarUrlApi(variables?.VITE_API_URL)
  if (errorUrl) errores.push(errorUrl)

  const valorTiempo = variables?.VITE_API_TIMEOUT
  const tiempo = valorTiempo === undefined || valorTiempo === ''
    ? TIEMPO_ESPERA_PREDETERMINADO
    : Number(valorTiempo)
  const tiempoValido = Number.isFinite(tiempo) && tiempo > 0
  if (!tiempoValido) errores.push('VITE_API_TIMEOUT debe ser un número positivo.')

  const modo = variables?.MODE || variables?.NODE_ENV || 'development'
  return Object.freeze({
    urlApi: url,
    tiempoEspera: tiempoValido ? tiempo : TIEMPO_ESPERA_PREDETERMINADO,
    apiConfigurada: Boolean(url) && !errorUrl,
    modo,
    produccion: modo === 'production',
    valida: errores.length === 0,
    errores: Object.freeze(errores),
  })
}

export const configuracionEntorno = leerConfiguracionEntorno()
