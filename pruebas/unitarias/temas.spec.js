import { afterEach, describe, expect, it, vi } from 'vitest'
import { PREFERENCIAS_PREDETERMINADAS } from '@/compartido/contratos/preferencias.contratos'
import { aplicarTema, obtenerTemaDelSistema, resolverTema } from '@/compartido/utilidades/temas'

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

describe('resolverTema', () => {
  it('resuelve la preferencia clara', () => {
    expect(resolverTema('claro', true)).toBe('claro')
  })

  it('resuelve la preferencia oscura', () => {
    expect(resolverTema('oscuro', false)).toBe('oscuro')
  })

  it('resuelve automático como claro cuando el sistema es claro', () => {
    expect(resolverTema('automatico', false)).toBe('claro')
  })

  it('resuelve automático como oscuro cuando el sistema es oscuro', () => {
    expect(resolverTema('automatico', true)).toBe('oscuro')
  })

  it('utiliza la preferencia predeterminada ante un valor inválido', () => {
    expect(resolverTema('sepia')).toBe(PREFERENCIAS_PREDETERMINADAS.tema)
  })

  it('utiliza la preferencia predeterminada ante null', () => {
    expect(resolverTema(null)).toBe(PREFERENCIAS_PREDETERMINADAS.tema)
  })

  it('utiliza la preferencia predeterminada ante undefined', () => {
    expect(resolverTema(undefined)).toBe(PREFERENCIAS_PREDETERMINADAS.tema)
  })
})

describe('obtenerTemaDelSistema', () => {
  it('consulta matchMedia con la preferencia de color oscura', () => {
    const matchMedia = vi.fn(() => ({ matches: true }))
    vi.stubGlobal('window', { matchMedia })

    expect(obtenerTemaDelSistema()).toBe(true)
    expect(matchMedia).toHaveBeenCalledWith('(prefers-color-scheme: dark)')
  })

  it('devuelve false cuando el sistema prefiere colores claros', () => {
    vi.stubGlobal('window', { matchMedia: vi.fn(() => ({ matches: false })) })
    expect(obtenerTemaDelSistema()).toBe(false)
  })

  it('usa claro si window no está disponible', () => {
    vi.stubGlobal('window', undefined)
    expect(obtenerTemaDelSistema()).toBe(false)
  })

  it('usa claro si matchMedia no está disponible o falla', () => {
    vi.stubGlobal('window', {})
    expect(obtenerTemaDelSistema()).toBe(false)

    vi.stubGlobal('window', { matchMedia: vi.fn(() => { throw new Error('No disponible') }) })
    expect(obtenerTemaDelSistema()).toBe(false)
  })
})

describe('aplicarTema', () => {
  it('aplica el tema claro', () => {
    const raiz = crearElementoRaiz('otra-clase')
    expect(aplicarTema('claro', raiz)).toBe('claro')
    expect(raiz.clases).toEqual(new Set(['otra-clase', 'tema-claro']))
  })

  it('aplica el tema oscuro', () => {
    const raiz = crearElementoRaiz()
    expect(aplicarTema('oscuro', raiz)).toBe('oscuro')
    expect(raiz.clases.has('tema-oscuro')).toBe(true)
  })

  it('sustituye solamente clases de tema y conserva las demás clases', () => {
    const raiz = crearElementoRaiz('tema-claro', 'tema-oscuro', 'raiz-erp', 'otra-clase')
    aplicarTema('oscuro', raiz)
    expect(raiz.clases).toEqual(new Set(['raiz-erp', 'otra-clase', 'tema-oscuro']))
  })

  it('es idempotente al aplicar repetidamente el mismo tema', () => {
    const raiz = crearElementoRaiz('erp')
    aplicarTema('oscuro', raiz)
    aplicarTema('oscuro', raiz)
    expect(raiz.clases).toEqual(new Set(['erp', 'tema-oscuro']))
  })

  it('aplica al document.documentElement cuando no se proporciona raíz', () => {
    const raiz = crearElementoRaiz('erp')
    vi.stubGlobal('document', { documentElement: raiz })
    expect(aplicarTema('oscuro')).toBe('oscuro')
    expect(raiz.clases.has('tema-oscuro')).toBe(true)
  })

  it('no falla cuando no hay DOM y no cambia la raíz ante un tema inválido', () => {
    vi.stubGlobal('document', undefined)
    expect(aplicarTema('claro')).toBe(false)

    const raiz = crearElementoRaiz('tema-claro', 'conservar')
    expect(aplicarTema('automatico', raiz)).toBe(false)
    expect(raiz.clases).toEqual(new Set(['tema-claro', 'conservar']))
  })
})
