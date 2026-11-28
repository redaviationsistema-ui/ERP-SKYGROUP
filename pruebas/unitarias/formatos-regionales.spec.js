import { describe, expect, it } from 'vitest'
import {
  formatearDecimal,
  formatearEntero,
  formatearMoneda,
  formatearNumero,
  formatearPorcentaje,
} from '../../src/compartido/utilidades/formatos-regionales.js'

describe('formatos regionales', () => {
  it('formatea números positivos, negativos y cero', () => {
    expect(formatearNumero(1234.5, 'en-US')).toBe('1,234.5')
    expect(formatearNumero(-1234.5, 'en-US')).toBe('-1,234.5')
    expect(formatearNumero(0, 'en-US')).toBe('0')
  })

  it('formatea enteros y decimales con precisión solicitada', () => {
    expect(formatearEntero(1234.8, 'en-US')).toBe('1,235')
    expect(formatearDecimal(12.345, 'en-US')).toBe('12.35')
    expect(formatearDecimal(12.345, 'en-US', 3)).toBe('12.345')
    expect(formatearDecimal(12, 'en-US', 0)).toBe('12')
  })

  it.each(['USD', 'MXN', 'EUR', 'JPY'])('formatea moneda %s usando precisión propia', (codigo) => {
    const partes = new Intl.NumberFormat('en-US', { style: 'currency', currency: codigo, currencyDisplay: 'code' }).formatToParts(12.34)
    expect(formatearMoneda(12.34, codigo, 'en-US')).toContain(partes.find((parte) => parte.type === 'currency').value)
  })

  it.each(['GBP', 'CAD', 'CHF'])('acepta moneda válida %s', (codigo) => {
    expect(formatearMoneda(1, codigo, 'en-US')).not.toBe('—')
  })

  it('formatea porcentajes como proporciones, incluidos negativos y mayores a uno', () => {
    expect(formatearPorcentaje(0.15, 'en-US')).toBe('15%')
    expect(formatearPorcentaje(-0.05, 'en-US')).toBe('-5%')
    expect(formatearPorcentaje(1.25, 'en-US')).toBe('125%')
    expect(formatearPorcentaje(0.075, 'en-US')).toBe('7.5%')
  })

  it.each([null, undefined, NaN, Infinity, -Infinity, '', '12.5'])('representa dato no numérico o no finito como no disponible: %s', (valor) => {
    expect(formatearNumero(valor, 'es-MX')).toBe('—')
  })

  it('usa español de México ante locale no permitido', () => {
    expect(formatearDecimal(1234.5, 'fr-FR', 1)).toBe(formatearDecimal(1234.5, 'es-MX', 1))
  })

  it('rechaza código monetario mal formado', () => {
    expect(() => formatearMoneda(10, 'usd', 'es-MX')).toThrow(RangeError)
  })

  it.each([-1, 21, 1.5, NaN])('rechaza precisión decimal inválida: %s', (decimales) => {
    expect(() => formatearDecimal(1, 'es-MX', decimales)).toThrow(RangeError)
  })
})
