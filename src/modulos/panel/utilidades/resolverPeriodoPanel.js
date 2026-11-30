import { PERIODO_PREDETERMINADO_PANEL } from '../configuraciones/periodos-panel.configuracion'
import { validarFiltrosPanel, validarPeriodoPanel } from '../contratos/periodos-panel.contratos'

const MILISEGUNDOS_DIA = 86_400_000

function desdeCalendario(valor) {
  const [anio, mes, dia] = valor.split('-').map(Number)
  return new Date(Date.UTC(anio, mes - 1, dia))
}

function aCalendario(fecha) {
  return `${String(fecha.getUTCFullYear()).padStart(4, '0')}-${String(fecha.getUTCMonth() + 1).padStart(2, '0')}-${String(fecha.getUTCDate()).padStart(2, '0')}`
}

function desplazarDias(valor, cantidad) {
  const fecha = desdeCalendario(valor)
  fecha.setUTCDate(fecha.getUTCDate() + cantidad)
  return aCalendario(fecha)
}

function finDeMes(anio, mesIndice) {
  return new Date(Date.UTC(anio, mesIndice + 1, 0)).getUTCDate()
}

function limitesMes(anio, mesIndice) {
  const fecha = new Date(Date.UTC(anio, mesIndice, 1))
  const anioNormalizado = fecha.getUTCFullYear()
  const mesNormalizado = fecha.getUTCMonth()
  return {
    fechaInicial: aCalendario(fecha),
    fechaFinal: aCalendario(new Date(Date.UTC(anioNormalizado, mesNormalizado, finDeMes(anioNormalizado, mesNormalizado)))),
  }
}

export function obtenerFechaEnZonaHoraria(instante = new Date(), zonaHoraria = 'UTC') {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: zonaHoraria,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(instante)
  const valores = Object.fromEntries(partes.map(({ type, value }) => [type, value]))
  return `${valores.year}-${valores.month}-${valores.day}`
}

function resolverRangoPeriodo(periodoId, hoy, fechaInicial, fechaFinal) {
  const fecha = desdeCalendario(hoy)
  const anio = fecha.getUTCFullYear()
  const mes = fecha.getUTCMonth()
  switch (periodoId) {
    case 'hoy': return { fechaInicial: hoy, fechaFinal: hoy }
    case 'ayer': return { fechaInicial: desplazarDias(hoy, -1), fechaFinal: desplazarDias(hoy, -1) }
    case 'semana-actual': {
      const dia = fecha.getUTCDay() || 7
      return { fechaInicial: desplazarDias(hoy, 1 - dia), fechaFinal: hoy }
    }
    case 'semana-anterior': {
      const dia = fecha.getUTCDay() || 7
      const fechaFinalAnterior = desplazarDias(hoy, -dia)
      return { fechaInicial: desplazarDias(fechaFinalAnterior, -6), fechaFinal: fechaFinalAnterior }
    }
    case 'mes-actual': return { fechaInicial: `${String(anio).padStart(4, '0')}-${String(mes + 1).padStart(2, '0')}-01`, fechaFinal: hoy }
    case 'mes-anterior': return limitesMes(anio, mes - 1)
    case 'trimestre-actual': {
      const mesInicial = Math.floor(mes / 3) * 3
      return { fechaInicial: `${anio}-${String(mesInicial + 1).padStart(2, '0')}-01`, fechaFinal: hoy }
    }
    case 'anio-actual': return { fechaInicial: `${anio}-01-01`, fechaFinal: hoy }
    case 'personalizado': return { fechaInicial, fechaFinal }
    default: throw new TypeError('El periodo seleccionado no está permitido.')
  }
}

function compararPeriodo(rango, tipo) {
  if (tipo === 'sin-comparativa') return null
  if (tipo === 'periodo-anterior-equivalente') {
    const dias = (desdeCalendario(rango.fechaFinal) - desdeCalendario(rango.fechaInicial)) / MILISEGUNDOS_DIA + 1
    const fechaFinal = desplazarDias(rango.fechaInicial, -1)
    return { fechaInicial: desplazarDias(fechaFinal, -(dias - 1)), fechaFinal }
  }
  const desplazarAnio = (valor) => {
    const fecha = desdeCalendario(valor)
    const anio = fecha.getUTCFullYear() - 1
    const mes = fecha.getUTCMonth()
    const dia = Math.min(fecha.getUTCDate(), finDeMes(anio, mes))
    return aCalendario(new Date(Date.UTC(anio, mes, dia)))
  }
  return { fechaInicial: desplazarAnio(rango.fechaInicial), fechaFinal: desplazarAnio(rango.fechaFinal) }
}

/** Resuelve fechas calendario como cadenas civiles; los cálculos no las convierten a instantes locales. */
export function resolverPeriodoPanel({
  periodoId = PERIODO_PREDETERMINADO_PANEL,
  fechaInicial = null,
  fechaFinal = null,
  comparativa = 'periodo-anterior-equivalente',
  zonaHoraria,
  ahora = new Date(),
} = {}) {
  const filtros = validarFiltrosPanel({ periodoId, fechaInicial, fechaFinal, comparativa, zonaHoraria })
  if (!filtros.success) return { success: false, error: filtros.error }
  const hoy = obtenerFechaEnZonaHoraria(ahora, zonaHoraria)
  const rango = resolverRangoPeriodo(periodoId, hoy, fechaInicial, fechaFinal)
  const periodo = validarPeriodoPanel({
    periodoId,
    ...rango,
    comparativa,
    periodoComparativo: compararPeriodo(rango, comparativa),
    zonaHoraria,
  })
  return periodo.success
    ? { success: true, data: Object.freeze(periodo.data) }
    : { success: false, error: periodo.error }
}

export function obtenerRangoMesActual(zonaHoraria, ahora = new Date()) {
  return resolverRangoPeriodo('mes-actual', obtenerFechaEnZonaHoraria(ahora, zonaHoraria))
}
