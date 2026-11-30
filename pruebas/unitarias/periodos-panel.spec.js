import { describe, expect, it } from 'vitest'
import { resolverPeriodoPanel } from '@/modulos/panel/utilidades/resolverPeriodoPanel'

const ahora = new Date('2026-11-28T18:30:00.000Z')

describe('resolución de periodos del panel', () => {
  it('resuelve hoy y ayer con fecha civil de la zona horaria empresarial', () => {
    const hoyMx = resolverPeriodoPanel({ periodoId: 'hoy', comparativa: 'sin-comparativa', zonaHoraria: 'America/Mexico_City', ahora })
    expect(hoyMx.data).toMatchObject({ fechaInicial: '2026-11-28', fechaFinal: '2026-11-28' })
    const hoyLosAngeles = resolverPeriodoPanel({ periodoId: 'hoy', comparativa: 'sin-comparativa', zonaHoraria: 'America/Los_Angeles', ahora: new Date('2026-11-28T02:00:00Z') })
    expect(hoyLosAngeles.data.fechaInicial).toBe('2026-11-27')
  })

  it('usa lunes como inicio de semana y limita la semana actual al día vigente', () => {
    expect(resolverPeriodoPanel({ periodoId: 'semana-actual', comparativa: 'sin-comparativa', zonaHoraria: 'UTC', ahora }).data)
      .toMatchObject({ fechaInicial: '2026-11-23', fechaFinal: '2026-11-28' })
    expect(resolverPeriodoPanel({ periodoId: 'semana-anterior', comparativa: 'sin-comparativa', zonaHoraria: 'UTC', ahora }).data)
      .toMatchObject({ fechaInicial: '2026-11-16', fechaFinal: '2026-11-22' })
  })

  it('resuelve los límites reales de mes, trimestre y año sin extender periodos en curso', () => {
    expect(resolverPeriodoPanel({ periodoId: 'mes-actual', comparativa: 'sin-comparativa', zonaHoraria: 'UTC', ahora }).data)
      .toMatchObject({ fechaInicial: '2026-11-01', fechaFinal: '2026-11-28' })
    expect(resolverPeriodoPanel({ periodoId: 'mes-anterior', comparativa: 'sin-comparativa', zonaHoraria: 'UTC', ahora }).data)
      .toMatchObject({ fechaInicial: '2026-10-01', fechaFinal: '2026-10-31' })
    expect(resolverPeriodoPanel({ periodoId: 'trimestre-actual', comparativa: 'sin-comparativa', zonaHoraria: 'UTC', ahora }).data)
      .toMatchObject({ fechaInicial: '2026-10-01', fechaFinal: '2026-11-28' })
    expect(resolverPeriodoPanel({ periodoId: 'anio-actual', comparativa: 'sin-comparativa', zonaHoraria: 'UTC', ahora }).data)
      .toMatchObject({ fechaInicial: '2026-01-01', fechaFinal: '2026-11-28' })
  })

  it('define la comparativa anterior equivalente como intervalo inmediatamente anterior de igual duración', () => {
    expect(resolverPeriodoPanel({ periodoId: 'mes-actual', zonaHoraria: 'UTC', ahora }).data.periodoComparativo)
      .toEqual({ fechaInicial: '2026-10-04', fechaFinal: '2026-10-31' })
  })

  it('mapea el año anterior con ajuste válido para el 29 de febrero', () => {
    const resultado = resolverPeriodoPanel({
      periodoId: 'personalizado', fechaInicial: '2024-02-29', fechaFinal: '2024-03-01',
      comparativa: 'mismo-periodo-anio-anterior', zonaHoraria: 'UTC', ahora,
    })
    expect(resultado.data.periodoComparativo).toEqual({ fechaInicial: '2023-02-28', fechaFinal: '2023-03-01' })
  })

  it('rechaza rangos incompletos, fechas inexistentes e intervalos invertidos', () => {
    const base = { periodoId: 'personalizado', comparativa: 'sin-comparativa', zonaHoraria: 'UTC', ahora }
    expect(resolverPeriodoPanel({ ...base, fechaInicial: '2026-02-30', fechaFinal: '2026-03-01' }).success).toBe(false)
    expect(resolverPeriodoPanel({ ...base, fechaInicial: '2026-03-10', fechaFinal: '2026-03-01' }).success).toBe(false)
    expect(resolverPeriodoPanel({ ...base, fechaInicial: '2026-03-01', fechaFinal: null }).success).toBe(false)
  })
})
