import {
  IDIOMAS_DISPONIBLES,
  PREFERENCIAS_PREDETERMINADAS,
} from '@/compartido/contratos/preferencias.contratos'

const VALOR_NO_DISPONIBLE = '—'

function resolverIdioma(idioma = PREFERENCIAS_PREDETERMINADAS.idioma) {
  return IDIOMAS_DISPONIBLES.includes(idioma)
    ? idioma
    : PREFERENCIAS_PREDETERMINADAS.idioma
}

function obtenerNumeroValido(valor) {
  return typeof valor === 'number' && Number.isFinite(valor) ? valor : null
}

function aplicarFormato(valor, idioma, opciones = {}) {
  const numero = obtenerNumeroValido(valor)
  if (numero === null) return VALOR_NO_DISPONIBLE
  return new Intl.NumberFormat(resolverIdioma(idioma), opciones).format(numero)
}

export function formatearNumero(valor, idioma = PREFERENCIAS_PREDETERMINADAS.idioma) {
  return aplicarFormato(valor, idioma)
}

export function formatearEntero(valor, idioma = PREFERENCIAS_PREDETERMINADAS.idioma) {
  return aplicarFormato(valor, idioma, { maximumFractionDigits: 0 })
}

export function formatearDecimal(valor, idioma = PREFERENCIAS_PREDETERMINADAS.idioma, decimales = 2) {
  if (!Number.isInteger(decimales) || decimales < 0 || decimales > 20) {
    throw new RangeError('Cantidad de decimales no válida')
  }
  return aplicarFormato(valor, idioma, { minimumFractionDigits: decimales, maximumFractionDigits: decimales })
}

export function formatearMoneda(valor, moneda, idioma = PREFERENCIAS_PREDETERMINADAS.idioma) {
  if (typeof moneda !== 'string' || !/^[A-Z]{3}$/.test(moneda)) {
    throw new RangeError('Código de moneda no válido')
  }
  return aplicarFormato(valor, idioma, { style: 'currency', currency: moneda, currencyDisplay: 'code' })
}

export function formatearPorcentaje(valor, idioma = PREFERENCIAS_PREDETERMINADAS.idioma) {
  return aplicarFormato(valor, idioma, { style: 'percent', minimumFractionDigits: 0, maximumFractionDigits: 2 })
}

const ESTILOS_FECHA = Object.freeze(['short', 'medium', 'long', 'full'])
const ESTILOS_HORA = Object.freeze(['short', 'medium', 'long', 'full'])
const PATRON_FECHA_CALENDARIO = /^(\d{4})-(\d{2})-(\d{2})$/
const PATRON_INSTANTE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,9}))?(Z|[+-](\d{2}):(\d{2}))$/i

function obtenerFechaCalendario(valor) {
  if (typeof valor !== 'string' || !PATRON_FECHA_CALENDARIO.test(valor)) return null
  const fecha = new Date(`${valor}T00:00:00.000Z`)
  return Number.isNaN(fecha.getTime()) || fecha.toISOString().slice(0, 10) !== valor ? null : fecha
}

function validarComponentesFecha(anio, mes, dia) {
  if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return false
  const fecha = new Date(Date.UTC(anio, mes - 1, dia))
  return fecha.getUTCFullYear() === anio && fecha.getUTCMonth() === mes - 1 && fecha.getUTCDate() === dia
}

function obtenerInstanteValido(valor) {
  if (valor instanceof Date) return Number.isNaN(valor.getTime()) ? null : new Date(valor.getTime())
  if (typeof valor !== 'string') return null
  const partes = valor.match(PATRON_INSTANTE)
  if (!partes) return null
  const [, anioTexto, mesTexto, diaTexto, horaTexto, minutoTexto, segundoTexto, , zona, offsetHoraTexto, offsetMinutoTexto] = partes
  const anio = Number(anioTexto)
  const mes = Number(mesTexto)
  const dia = Number(diaTexto)
  const hora = Number(horaTexto)
  const minuto = Number(minutoTexto)
  const segundo = Number(segundoTexto)
  if (!validarComponentesFecha(anio, mes, dia) || hora > 23 || minuto > 59 || segundo > 59) return null
  if (zona.toUpperCase() !== 'Z') {
    const offsetHora = Number(offsetHoraTexto)
    const offsetMinuto = Number(offsetMinutoTexto)
    if (offsetHora > 23 || offsetMinuto > 59) return null
  }
  const milisegundos = Number((partes[7] ?? '').slice(0, 3).padEnd(3, '0'))
  const fecha = new Date(Date.UTC(anio, mes - 1, dia, hora, minuto, segundo, milisegundos))
  const desplazamiento = zona.toUpperCase() === 'Z' ? 0 : (Number(offsetHoraTexto) * 60 + Number(offsetMinutoTexto)) * (zona[0] === '+' ? 1 : -1)
  fecha.setUTCMinutes(fecha.getUTCMinutes() - desplazamiento)
  return Number.isNaN(fecha.getTime()) ? null : fecha
}

function validarEstilo(estilo, permitidos, nombre) {
  if (!permitidos.includes(estilo)) throw new RangeError(`Estilo de ${nombre} no válido`)
}

export function esZonaHorariaValida(zonaHoraria) {
  if (typeof zonaHoraria !== 'string' || !zonaHoraria.trim()) return false
  try {
    new Intl.DateTimeFormat('es-MX', { timeZone: zonaHoraria })
    return true
  } catch {
    return false
  }
}

function resolverZonaHoraria(zonaHoraria) {
  const zona = zonaHoraria ?? 'UTC'
  if (!esZonaHorariaValida(zona)) throw new RangeError('Zona horaria no válida')
  return zona
}

export function formatearFecha(valor, idioma = PREFERENCIAS_PREDETERMINADAS.idioma, estilo = 'medium') {
  validarEstilo(estilo, ESTILOS_FECHA, 'fecha')
  const fecha = obtenerFechaCalendario(valor)
  if (!fecha) return VALOR_NO_DISPONIBLE
  return new Intl.DateTimeFormat(resolverIdioma(idioma), { dateStyle: estilo, timeZone: 'UTC' }).format(fecha)
}

export function formatearFechaCorta(valor, idioma = PREFERENCIAS_PREDETERMINADAS.idioma) {
  return formatearFecha(valor, idioma, 'short')
}

export function formatearFechaLarga(valor, idioma = PREFERENCIAS_PREDETERMINADAS.idioma) {
  return formatearFecha(valor, idioma, 'long')
}

export function formatearHora(valor, idioma = PREFERENCIAS_PREDETERMINADAS.idioma, zonaHoraria = 'UTC', estilo = 'short') {
  validarEstilo(estilo, ESTILOS_HORA, 'hora')
  const fecha = obtenerInstanteValido(valor)
  if (!fecha) return VALOR_NO_DISPONIBLE
  return new Intl.DateTimeFormat(resolverIdioma(idioma), { timeStyle: estilo, timeZone: resolverZonaHoraria(zonaHoraria) }).format(fecha)
}

export function formatearFechaHora(valor, idioma = PREFERENCIAS_PREDETERMINADAS.idioma, zonaHoraria = 'UTC', estiloFecha = 'medium', estiloHora = 'short') {
  validarEstilo(estiloFecha, ESTILOS_FECHA, 'fecha')
  validarEstilo(estiloHora, ESTILOS_HORA, 'hora')
  const fecha = obtenerInstanteValido(valor)
  if (!fecha) return VALOR_NO_DISPONIBLE
  return new Intl.DateTimeFormat(resolverIdioma(idioma), { dateStyle: estiloFecha, timeStyle: estiloHora, timeZone: resolverZonaHoraria(zonaHoraria) }).format(fecha)
}

export function formatearHoraCalendario(valor, idioma = PREFERENCIAS_PREDETERMINADAS.idioma, incluirSegundos = false) {
  if (typeof valor !== 'string') return VALOR_NO_DISPONIBLE
  const partes = valor.match(/^(\d{2}):(\d{2})(?::(\d{2}))?$/)
  if (!partes) return VALOR_NO_DISPONIBLE
  const hora = Number(partes[1])
  const minuto = Number(partes[2])
  const segundo = partes[3] === undefined ? 0 : Number(partes[3])
  if (hora > 23 || minuto > 59 || segundo > 59) return VALOR_NO_DISPONIBLE
  const fechaFija = new Date(Date.UTC(2000, 0, 1, hora, minuto, incluirSegundos ? segundo : 0))
  const opciones = incluirSegundos
    ? { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', timeZone: 'UTC' }
    : { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'UTC' }
  return new Intl.DateTimeFormat(resolverIdioma(idioma), opciones).format(fechaFija)
}
