import { afterEach, describe, expect, it, vi } from 'vitest'
import { PREFERENCIAS_PREDETERMINADAS } from '@/compartido/contratos/preferencias.contratos'
import { aplicarDensidad, resolverDensidad } from '@/compartido/utilidades/densidades'

afterEach(() => vi.unstubAllGlobals())

function crearElementoRaiz(...clasesIniciales) {
  const clases = new Set(clasesIniciales)
  return {
    clases,
    classList: {
      add: (...nuevas) => nuevas.forEach((clase) => clases.add(clase)),
      remove: (...anteriores) => anteriores.forEach((clase) => clases.delete(clase)),
    },
  }
}

describe('resolverDensidad', () => {
  it('resuelve la densidad compacta', () => expect(resolverDensidad('compacta')).toBe('compacta'))
  it('resuelve la densidad normal', () => expect(resolverDensidad('normal')).toBe('normal'))
  it('resuelve la densidad amplia', () => expect(resolverDensidad('amplia')).toBe('amplia'))
  it('usa la preferencia predeterminada para un valor inválido', () => {
    expect(resolverDensidad('extra-grande')).toBe(PREFERENCIAS_PREDETERMINADAS.densidad)
  })
  it('usa la preferencia predeterminada para null', () => {
    expect(resolverDensidad(null)).toBe(PREFERENCIAS_PREDETERMINADAS.densidad)
  })
  it('usa la preferencia predeterminada para undefined', () => {
    expect(resolverDensidad(undefined)).toBe(PREFERENCIAS_PREDETERMINADAS.densidad)
  })
})

describe('aplicarDensidad', () => {
  it.each(['compacta', 'normal', 'amplia'])('aplica la densidad %s', (densidad) => {
    const raiz = crearElementoRaiz('otra-clase')
    expect(aplicarDensidad(densidad, raiz)).toBe(densidad)
    expect(raiz.clases.has(`densidad-${densidad}`)).toBe(true)
  })

  it('sustituye la densidad anterior', () => {
    const raiz = crearElementoRaiz('densidad-compacta', 'ajena')
    aplicarDensidad('amplia', raiz)
    expect(raiz.clases).toEqual(new Set(['ajena', 'densidad-amplia']))
  })

  it('elimina clases de densidad simultáneas', () => {
    const raiz = crearElementoRaiz('densidad-compacta', 'densidad-normal', 'densidad-amplia')
    aplicarDensidad('normal', raiz)
    expect(raiz.clases).toEqual(new Set(['densidad-normal']))
  })

  it('conserva clases de tema', () => {
    const raiz = crearElementoRaiz('tema-oscuro', 'densidad-compacta')
    aplicarDensidad('normal', raiz)
    expect(raiz.clases).toEqual(new Set(['tema-oscuro', 'densidad-normal']))
  })

  it('conserva clases ajenas', () => {
    const raiz = crearElementoRaiz('raiz-erp', 'personalizada')
    aplicarDensidad('amplia', raiz)
    expect(raiz.clases).toEqual(new Set(['raiz-erp', 'personalizada', 'densidad-amplia']))
  })

  it('es idempotente si se aplica repetidamente', () => {
    const raiz = crearElementoRaiz('tema-claro')
    aplicarDensidad('normal', raiz)
    aplicarDensidad('normal', raiz)
    expect(raiz.clases).toEqual(new Set(['tema-claro', 'densidad-normal']))
  })

  it('devuelve false si no existe DOM ni una raíz explícita', () => {
    vi.stubGlobal('document', undefined)
    expect(aplicarDensidad('compacta')).toBe(false)
  })

  it('aplica la densidad a la raíz explícita', () => {
    const raiz = crearElementoRaiz('tema-claro')
    expect(aplicarDensidad('amplia', raiz)).toBe('amplia')
    expect(raiz.clases).toEqual(new Set(['tema-claro', 'densidad-amplia']))
  })
})
