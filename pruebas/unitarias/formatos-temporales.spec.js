import { describe, expect, it } from 'vitest'
import {
  esZonaHorariaValida,
  formatearFecha,
  formatearFechaCorta,
  formatearFechaHora,
  formatearFechaLarga,
  formatearHora,
  formatearHoraCalendario,
} from '../../src/compartido/utilidades/formatos-regionales.js'

const partes = (fecha, idioma, opciones) => new Intl.DateTimeFormat(idioma, opciones).format(fecha).replace(/[\u00a0\u202f]/g, ' ')

describe('formatos de fechas calendario', () => {
  it('formatea fecha válida, corta, larga y por idioma sin variar el día local', () => {
    expect(formatearFecha('2026-11-27', 'es-MX')).toBe(partes(new Date('2026-11-27T00:00:00Z'), 'es-MX', { dateStyle: 'medium', timeZone: 'UTC' }))
    expect(formatearFechaCorta('2026-11-27', 'en-US')).toBe(partes(new Date('2026-11-27T00:00:00Z'), 'en-US', { dateStyle: 'short', timeZone: 'UTC' }))
    expect(formatearFechaLarga('2026-11-27', 'es-MX')).toBe(partes(new Date('2026-11-27T00:00:00Z'), 'es-MX', { dateStyle: 'long', timeZone: 'UTC' }))
  })
  it('acepta año bisiesto real y rechaza fechas civiles imposibles', () => {
    expect(formatearFecha('2024-02-29', 'es-MX')).not.toBe('—')
    for (const valor of ['2025-02-29', '2026-02-30', '2026-13-01', '2026-00-01', '2026-04-31', '27/11/2026', '', null, undefined]) {
      expect(formatearFecha(valor, 'es-MX')).toBe('—')
    }
  })
  it('rechaza estilo inválido y usa es-MX ante idioma inválido', () => {
    expect(() => formatearFecha('2026-11-27', 'es-MX', 'invalid')).toThrow(RangeError)
    expect(formatearFecha('2026-11-27', 'fr-FR')).toBe(formatearFecha('2026-11-27', 'es-MX'))
  })
})

describe('formatos de instantes', () => {
  it('formatea UTC, desplazamiento explícito y Date válido', () => {
    expect(formatearHora('2026-11-27T18:30:00Z', 'en-US')).toBe(formatearHora('2026-11-27T12:30:00-06:00', 'en-US'))
    expect(formatearFechaHora(new Date('2026-11-27T18:30:00Z'), 'en-US')).not.toBe('—')
  })
  it.each([new Date(NaN), '2026-11-27T12:30:00', '2026-02-30T12:30:00Z', '2026-11-27T25:00:00Z', '2026-11-27T12:60:00Z', '2026-11-27T12:30:00+25:00', 123])('rechaza instante ambiguo o inválido: %s', (valor) => {
    expect(formatearFechaHora(valor, 'es-MX')).toBe('—')
  })
  it('rechaza zona y estilos inválidos; omitir zona utiliza UTC', () => {
    expect(formatearHora('2026-11-27T18:30:00Z', 'en-US')).toBe(formatearHora('2026-11-27T18:30:00Z', 'en-US', 'UTC'))
    expect(() => formatearHora('2026-11-27T18:30:00Z', 'es-MX', 'Mars/Olympus')).toThrow(RangeError)
    expect(() => formatearHora('2026-11-27T18:30:00Z', 'es-MX', 'UTC', 'invalid')).toThrow(RangeError)
  })
  it('admite zonas horarias Intl conocidas y rechaza zonas inexistentes', () => {
    for (const zona of ['UTC', 'America/Mexico_City', 'America/New_York', 'America/Los_Angeles', 'Europe/London', 'Europe/Madrid', 'Asia/Tokyo']) {
      expect(esZonaHorariaValida(zona)).toBe(true)
    }
    expect(esZonaHorariaValida('Mars/Olympus')).toBe(false)
    expect(esZonaHorariaValida('')).toBe(false)
  })
  it('aplica conversión zonal y cruza de día cuando corresponde', () => {
    const instante = '2026-11-27T01:30:00Z'
    expect(formatearFechaHora(instante, 'en-US', 'UTC', 'short', 'short'))
      .not.toBe(formatearFechaHora(instante, 'en-US', 'America/Los_Angeles', 'short', 'short'))
  })
  it('refleja horario de verano e invierno de una zona con DST', () => {
    const invierno = formatearHora('2026-01-15T12:00:00Z', 'en-US', 'America/New_York')
    const verano = formatearHora('2026-07-15T12:00:00Z', 'en-US', 'America/New_York')
    expect(invierno).not.toBe(verano)
  })
})

describe('horas independientes', () => {
  it.each([['14:30', false], ['14:30:00', true], ['00:00', false], ['23:59:59', true]])('formatea %s', (valor, segundos) => {
    expect(formatearHoraCalendario(valor, 'en-US', segundos)).not.toBe('—')
  })
  it.each(['24:00', '25:30', '14:75', '14:30:99', '4:30', '14:30:0', ''])('rechaza hora inválida %s', (valor) => {
    expect(formatearHoraCalendario(valor, 'es-MX')).toBe('—')
  })
})
