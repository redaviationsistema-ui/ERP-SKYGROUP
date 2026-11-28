import { TAMANOS_COMPONENTES } from './componentes.contratos'

export const TIPOS_ENTRADA = Object.freeze(['texto', 'correo', 'telefono', 'busqueda', 'url'])
export const FORMATOS_SELECCION = Object.freeze(['individual', 'multiple', 'radio'])
export const VALORES_VACIOS_CAMPO = Object.freeze({ texto: '', numero: null, fecha: null, hora: null, seleccion: null })
export const TAMANOS_CONTROLES = TAMANOS_COMPONENTES
export const PRECISION_MONETARIA_MAXIMA = 20
export const CODIGO_DECIMAL_CANONICO = /^[+-]?(?:\d+)(?:\.\d+)?$/
export const FECHA_CALENDARIO_ISO = /^\d{4}-\d{2}-\d{2}$/
export const HORA_CIVIL_ISO = /^(?:[01]\d|2[0-3]):[0-5]\d$/

const PROPIEDADES_CAMPO = Object.freeze({
  id: { type: String, default: '' },
  etiqueta: { type: String, default: '' },
  ayuda: { type: String, default: '' },
  error: { type: [String, Array, Object], default: null },
  nombreCampo: { type: String, default: '' },
  obligatorio: { type: Boolean, default: false },
  deshabilitado: { type: Boolean, default: false },
  soloLectura: { type: Boolean, default: false },
  tamano: { type: String, default: 'normal', validator: (valor) => TAMANOS_CONTROLES.includes(valor) },
})

/** Devuelve definiciones Vue nuevas para mantener comunes los props accesibles de cada control. */
export function crearPropiedadesCampo() {
  return Object.fromEntries(Object.entries(PROPIEDADES_CAMPO).map(([nombre, propiedad]) => [nombre, { ...propiedad }]))
}

/** Extrae únicamente las props que corresponden a CampoBase. */
export function extraerPropiedadesCampo(propiedades) {
  return Object.fromEntries(Object.keys(PROPIEDADES_CAMPO).map((nombre) => [nombre, propiedades[nombre]]))
}

export function validarCodigoMoneda(codigo) {
  if (typeof codigo !== 'string' || !/^[A-Z]{3}$/.test(codigo)) return false
  try {
    if (typeof Intl.supportedValuesOf === 'function' && !Intl.supportedValuesOf('currency').includes(codigo)) return false
    new Intl.NumberFormat('en-US', { style: 'currency', currency: codigo })
    return true
  } catch {
    return false
  }
}

export function validarFechaCalendario(valor) {
  if (typeof valor !== 'string' || !FECHA_CALENDARIO_ISO.test(valor)) return false
  const [anio, mes, dia] = valor.split('-').map(Number)
  const fecha = new Date(0)
  fecha.setUTCHours(0, 0, 0, 0)
  fecha.setUTCFullYear(anio, mes - 1, dia)
  return fecha.getUTCFullYear() === anio && fecha.getUTCMonth() === mes - 1 && fecha.getUTCDate() === dia
}

export function validarHoraCivil(valor) {
  return typeof valor === 'string' && HORA_CIVIL_ISO.test(valor)
}

export function validarDecimalCanonico(valor, precision = PRECISION_MONETARIA_MAXIMA) {
  if (typeof valor !== 'string' || !CODIGO_DECIMAL_CANONICO.test(valor)) return false
  if (!Number.isInteger(precision) || precision < 0 || precision > PRECISION_MONETARIA_MAXIMA) return false
  const fraccion = valor.split('.')[1] || ''
  return fraccion.length <= precision
}

/** Compara decimales canónicos mediante enteros escalados, sin pasar por Number. */
export function compararDecimalesCanonicos(primero, segundo) {
  if (!validarDecimalCanonico(primero) || !validarDecimalCanonico(segundo)) return null
  const escala = Math.max(primero.split('.')[1]?.length || 0, segundo.split('.')[1]?.length || 0)
  const convertir = (valor) => {
    const negativo = valor.startsWith('-')
    const absoluto = valor.replace(/^[+-]/, '')
    const [entero, fraccion = ''] = absoluto.split('.')
    const escalado = BigInt(`${entero}${fraccion.padEnd(escala, '0')}`)
    return negativo ? -escalado : escalado
  }
  const a = convertir(primero)
  const b = convertir(segundo)
  return a < b ? -1 : a > b ? 1 : 0
}

/** Obtiene una propiedad simple o anidada sin convertir el valor de la opción. */
export function obtenerValorCampo(opcion, ruta) {
  if (typeof ruta !== 'string' || !ruta) return undefined
  return ruta.split('.').reduce((valor, segmento) => valor?.[segmento], opcion)
}
