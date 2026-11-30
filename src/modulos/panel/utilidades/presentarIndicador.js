import { IndicadorSchema } from '../contratos/indicadores.contratos'

const PATRON_DECIMAL = /^(-?)(\d+)(?:\.(\d+))?$/

function resolverDecimal(valor) {
  const texto = typeof valor === 'number' && Number.isFinite(valor) ? String(valor) : valor
  if (typeof texto !== 'string') return null
  const partes = texto.match(PATRON_DECIMAL)
  return partes ? { signo: partes[1], entero: partes[2], fraccion: partes[3] ?? '' } : null
}

function formatoNumeroExacto(valor, idioma, { moneda, minimoDecimales = 0 } = {}) {
  const decimal = resolverDecimal(valor)
  if (!decimal || (moneda && !/^[A-Z]{3}$/.test(moneda))) return null

  const opcionesEntero = moneda
    ? { style: 'currency', currency: moneda, currencyDisplay: 'code', minimumFractionDigits: 0, maximumFractionDigits: 0 }
    : { maximumFractionDigits: 0 }
  let partes
  try {
    partes = new Intl.NumberFormat(idioma, opcionesEntero).formatToParts(BigInt(`${decimal.signo}${decimal.entero}`))
  } catch {
    return null
  }
  const fraccionMinima = moneda
    ? new Intl.NumberFormat(idioma, { style: 'currency', currency: moneda }).resolvedOptions().minimumFractionDigits
    : minimoDecimales
  const fraccion = decimal.fraccion.padEnd(Math.max(fraccionMinima, decimal.fraccion.length), '0')
  if (fraccion) {
    const indiceEntero = partes.findLastIndex((parte) => parte.type === 'integer')
    const separador = new Intl.NumberFormat(idioma).formatToParts(1.1).find((parte) => parte.type === 'decimal')?.value ?? '.'
    partes.splice(indiceEntero + 1, 0, { type: 'decimal', value: separador }, { type: 'fraction', value: fraccion })
  }
  return partes.map(({ value }) => value).join('')
}

function moverDecimalDosLugares(valor) {
  const decimal = resolverDecimal(valor)
  if (!decimal) return null
  const digitos = `${decimal.entero}${decimal.fraccion}`
  const posicion = decimal.entero.length + 2
  const normalizados = digitos.padEnd(posicion, '0')
  const entero = normalizados.slice(0, posicion) || '0'
  const fraccion = normalizados.slice(posicion).replace(/0+$/, '')
  return `${decimal.signo}${entero}${fraccion ? `.${fraccion}` : ''}`
}

export function compararDecimalCero(valor) {
  const decimal = resolverDecimal(valor)
  if (!decimal) return null
  const digitos = `${decimal.entero}${decimal.fraccion}`.replace(/^0+/, '')
  if (!digitos) return 0
  return decimal.signo ? -1 : 1
}

/** Presenta datos ya validados sin convertir cadenas monetarias de alta precisión a Number. */
export function presentarValorIndicador({ valor, tipo, unidad, moneda, convencionPorcentual, formatos, idioma = formatos?.idioma?.value ?? 'es-MX' } = {}) {
  if (valor === null || valor === undefined || valor === '') return Object.freeze({ estado: 'vacio', texto: '—', unidad: unidad ?? null, moneda: moneda ?? null })
  if (!resolverDecimal(valor)) return Object.freeze({ estado: 'invalido', texto: '—', unidad: null, moneda: null })

  let texto
  if (tipo === 'monetario') {
    if (!moneda) return Object.freeze({ estado: 'invalido', texto: '—', unidad: null, moneda: null })
    texto = typeof valor === 'number' && formatos
      ? formatos.formatearMoneda(valor, moneda)
      : formatoNumeroExacto(valor, idioma, { moneda })
  } else if (tipo === 'porcentual') {
    if (!convencionPorcentual || !['fraccion', 'directo'].includes(convencionPorcentual)) return Object.freeze({ estado: 'invalido', texto: '—', unidad: null, moneda: null })
    if (typeof valor === 'number' && formatos) {
      texto = convencionPorcentual === 'fraccion'
        ? formatos.formatearPorcentaje(valor)
        : `${formatos.formatearDecimal(valor, 2)} %`
    } else {
      const convertido = convencionPorcentual === 'fraccion' ? moverDecimalDosLugares(valor) : valor
      const numero = formatoNumeroExacto(convertido, idioma)
      texto = numero === null ? null : `${numero} %`
    }
  } else if (tipo === 'cantidad' && typeof valor === 'number' && formatos) {
    texto = Number.isInteger(valor) ? formatos.formatearEntero(valor) : formatos.formatearNumero(valor)
  } else if (tipo === 'duracion') {
    texto = `${valor}${unidad ? ` ${unidad}` : ''}`
  } else if (typeof valor === 'number' && formatos) {
    texto = formatos.formatearDecimal(valor, 2)
  } else {
    texto = formatoNumeroExacto(valor, idioma, { minimoDecimales: tipo === 'numerico' ? 2 : 0 })
  }

  return Object.freeze({
    estado: texto === null ? 'invalido' : 'disponible',
    texto: texto ?? '—',
    unidad: tipo === 'porcentual' ? null : unidad ?? null,
    moneda: moneda ?? null,
  })
}

export function presentarIndicador(valor, formatos) {
  const resultado = IndicadorSchema.safeParse(valor)
  if (!resultado.success) return Object.freeze({ estado: 'invalido', indicador: null, errores: resultado.error.issues })
  const indicador = resultado.data
  return Object.freeze({
    estado: indicador.disponibilidad,
    indicador,
    valor: presentarValorIndicador({ ...indicador, formatos }),
    monedasCompatibles: !indicador.monedaPeriodoAnterior || indicador.monedaPeriodoAnterior === indicador.moneda
      ? !indicador.monedaVariacion || indicador.monedaVariacion === indicador.moneda
      : false,
  })
}

export function obtenerDireccionVariacion(variacionAbsoluta, variacionPorcentual) {
  return compararDecimalCero(variacionAbsoluta ?? variacionPorcentual)
}

export function presentarPeriodoComparativo(periodo, formatos) {
  if (!periodo?.fechaInicial || !periodo?.fechaFinal) return null
  return `${formatos.formatearFecha(periodo.fechaInicial, 'short')} – ${formatos.formatearFecha(periodo.fechaFinal, 'short')}`
}

