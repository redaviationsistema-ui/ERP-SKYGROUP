const importeDecimal = /^(0|[1-9]\d*)(?:\.(\d+))?$/
const codigoMoneda = /^[A-Z]{3}$/

/** Presenta importes decimales sin convertirlos a Number ni redondear su precisión contractual. */
export function presentarPresupuesto(presupuesto, idioma = 'es-MX') {
  if (!presupuesto || typeof presupuesto.valor !== 'string' || !codigoMoneda.test(presupuesto.moneda)) return '—'
  const coincidencia = importeDecimal.exec(presupuesto.valor)
  if (!coincidencia) return '—'
  const [ , entero, fraccion ] = coincidencia
  const partes = new Intl.NumberFormat(idioma, {
    style: 'currency', currency: presupuesto.moneda, currencyDisplay: 'code', maximumFractionDigits: 0,
  }).formatToParts(BigInt(entero))
  if (fraccion) {
    const indiceEntero = partes.findLastIndex(({ type }) => type === 'integer')
    const separador = new Intl.NumberFormat(idioma).formatToParts(1.1).find(({ type }) => type === 'decimal')?.value ?? '.'
    partes.splice(indiceEntero + 1, 0, { type: 'decimal', value: separador }, { type: 'fraction', value: fraccion })
  }
  return partes.map(({ value }) => value).join('')
}
