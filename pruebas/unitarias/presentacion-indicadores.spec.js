import { describe, expect, it } from 'vitest'
import { compararDecimalCero, obtenerDireccionVariacion, presentarIndicador, presentarValorIndicador } from '@/modulos/panel/utilidades/presentarIndicador'

describe('presentación de indicadores', () => {
  it('distingue cero confirmado, valor ausente e inválido', () => {
    expect(presentarValorIndicador({ valor: 0, tipo: 'cantidad' }).texto).toBe('0')
    expect(presentarValorIndicador({ valor: null, tipo: 'cantidad' }).estado).toBe('vacio')
    expect(presentarValorIndicador({ valor: '', tipo: 'cantidad' }).estado).toBe('vacio')
    expect(presentarValorIndicador({ valor: 'doce', tipo: 'cantidad' }).estado).toBe('invalido')
  })

  it('agrupa importes en la configuración regional sin perder dígitos decimales', () => {
    const importe = presentarValorIndicador({ valor: '12345678901234567890.1234', tipo: 'monetario', moneda: 'MXN', idioma: 'es-MX' })
    expect(importe.estado).toBe('disponible')
    expect(importe.texto).toContain('1234')
    expect(importe.texto).toContain('MXN')
    expect(presentarValorIndicador({ valor: '23.70', tipo: 'numerico', idioma: 'en-US' }).texto).toContain('.70')
  })

  it('no presenta moneda ausente y conserva unidades de duración', () => {
    expect(presentarValorIndicador({ valor: '12.5', tipo: 'monetario', idioma: 'es-MX' }).estado).toBe('invalido')
    expect(presentarValorIndicador({ valor: '2.5', tipo: 'duracion', unidad: 'horas' }).texto).toBe('2.5 horas')
  })

  it('aplica una sola vez la convención explícita de porcentaje', () => {
    expect(presentarValorIndicador({ valor: '0.08', tipo: 'porcentual', convencionPorcentual: 'fraccion' }).texto).toContain('8 %')
    expect(presentarValorIndicador({ valor: '8', tipo: 'porcentual', convencionPorcentual: 'directo' }).texto).toContain('8 %')
    expect(presentarValorIndicador({ valor: '8', tipo: 'porcentual' }).estado).toBe('invalido')
  })

  it('obtiene dirección sin cálculos de negocio y conserva la neutralidad por defecto', () => {
    expect(compararDecimalCero('0.000')).toBe(0)
    expect(obtenerDireccionVariacion('123456789012345678901', null)).toBe(1)
    expect(obtenerDireccionVariacion('-0.01', null)).toBe(-1)
    expect(obtenerDireccionVariacion(null, null)).toBeNull()
  })

  it('valida los datos antes de presentarlos y detecta monedas incompatibles', () => {
    const resultado = presentarIndicador({
      identificador: 'indicador-ventas',
      valor: '100.00',
      valorPeriodoAnterior: '90.00',
      tipo: 'monetario',
      moneda: 'MXN',
      monedaPeriodoAnterior: 'USD',
      disponibilidad: 'disponible',
    })
    expect(resultado.estado).toBe('disponible')
    expect(resultado.monedasCompatibles).toBe(false)
    expect(presentarIndicador({ identificador: 'ventas', valor: 'incorrecto', tipo: 'monetario', moneda: 'MXN' }).estado).toBe('invalido')
  })
})
