import { afterEach, describe, expect, it, vi } from 'vitest'
import { createPinia } from 'pinia'
import { useAlmacenPreferencias } from '@/almacenes/preferencias.almacen'
import {
  detenerSincronizacionVisual,
  sincronizarPreferenciasVisuales,
} from '@/aplicacion/sincronizacion-visual'

function crearRaiz(...clasesIniciales) {
  const clases = new Set(clasesIniciales)
  const agregar = vi.fn((...nuevas) => nuevas.forEach((clase) => clases.add(clase)))
  const retirar = vi.fn((...anteriores) => anteriores.forEach((clase) => clases.delete(clase)))
  return {
    clases,
    classList: { add: agregar, remove: retirar },
    agregar,
    retirar,
  }
}

function crearMediaQuery(matches = false) {
  const listeners = new Set()
  const media = {
    matches,
    listeners,
    addEventListener: vi.fn((tipo, listener) => {
      if (tipo === 'change') listeners.add(listener)
    }),
    removeEventListener: vi.fn((tipo, listener) => {
      if (tipo === 'change') listeners.delete(listener)
    }),
    cambiar(matchesNuevo) {
      media.matches = matchesNuevo
      listeners.forEach((listener) => listener({ matches: matchesNuevo, media }))
    },
  }
  return media
}

function prepararEntorno({ temaSistema = false, matchMediaDisponible = true } = {}) {
  const raiz = crearRaiz('clase-ajena')
  const media = crearMediaQuery(temaSistema)
  const matchMedia = vi.fn(() => media)
  vi.stubGlobal('document', { documentElement: raiz })
  vi.stubGlobal('window', matchMediaDisponible ? { matchMedia } : {})
  const pinia = createPinia()
  const preferencias = useAlmacenPreferencias(pinia)
  return { raiz, media, matchMedia, pinia, preferencias }
}

afterEach(() => {
  detenerSincronizacionVisual()
  vi.unstubAllGlobals()
})

describe('sincronizarPreferenciasVisuales', () => {
  it('aplica inicialmente el tema predeterminado claro', () => {
    const { raiz, pinia } = prepararEntorno()
    sincronizarPreferenciasVisuales(pinia)
    expect(raiz.clases).toContain('tema-claro')
    expect(raiz.clases).not.toContain('tema-oscuro')
  })

  it('aplica inicialmente la densidad compacta predeterminada', () => {
    const { raiz, pinia } = prepararEntorno()
    sincronizarPreferenciasVisuales(pinia)
    expect(raiz.clases).toContain('densidad-compacta')
  })

  it('cambia reactivamente al tema oscuro', () => {
    const { raiz, pinia, preferencias } = prepararEntorno()
    sincronizarPreferenciasVisuales(pinia)
    preferencias.cambiarTema('oscuro')
    expect(raiz.clases).toContain('tema-oscuro')
    expect(raiz.clases).not.toContain('tema-claro')
  })

  it('regresa reactivamente al tema claro', () => {
    const { raiz, pinia, preferencias } = prepararEntorno()
    sincronizarPreferenciasVisuales(pinia)
    preferencias.cambiarTema('oscuro')
    preferencias.cambiarTema('claro')
    expect(raiz.clases).toContain('tema-claro')
    expect(raiz.clases).not.toContain('tema-oscuro')
  })

  it('activa el modo automático con la preferencia del sistema actual', () => {
    const { raiz, media, pinia, preferencias } = prepararEntorno({ temaSistema: true })
    sincronizarPreferenciasVisuales(pinia)
    preferencias.cambiarTema('automatico')
    expect(raiz.clases).toContain('tema-oscuro')
    expect(media.addEventListener).toHaveBeenCalledTimes(1)
  })

  it('resuelve el modo automático como oscuro si el sistema es oscuro', () => {
    const { raiz, pinia, preferencias } = prepararEntorno({ temaSistema: true })
    preferencias.cambiarTema('automatico')
    sincronizarPreferenciasVisuales(pinia)
    expect(raiz.clases).toContain('tema-oscuro')
  })

  it('resuelve el modo automático como claro si el sistema es claro', () => {
    const { raiz, pinia, preferencias } = prepararEntorno({ temaSistema: false })
    preferencias.cambiarTema('automatico')
    sincronizarPreferenciasVisuales(pinia)
    expect(raiz.clases).toContain('tema-claro')
  })

  it('actualiza el tema efectivo cuando cambia el sistema operativo', () => {
    const { raiz, media, pinia, preferencias } = prepararEntorno()
    sincronizarPreferenciasVisuales(pinia)
    preferencias.cambiarTema('automatico')
    media.cambiar(true)
    expect(raiz.clases).toContain('tema-oscuro')
    media.cambiar(false)
    expect(raiz.clases).toContain('tema-claro')
  })

  it('conserva automatico en Pinia aunque cambie el tema efectivo', () => {
    const { media, pinia, preferencias } = prepararEntorno()
    sincronizarPreferenciasVisuales(pinia)
    preferencias.cambiarTema('automatico')
    media.cambiar(true)
    expect(preferencias.tema).toBe('automatico')
  })

  it('retira el listener del sistema al elegir un tema explícito', () => {
    const { media, pinia, preferencias } = prepararEntorno()
    sincronizarPreferenciasVisuales(pinia)
    preferencias.cambiarTema('automatico')
    const listener = [...media.listeners][0]
    preferencias.cambiarTema('oscuro')
    expect(media.listeners.size).toBe(0)
    expect(media.removeEventListener).toHaveBeenCalledWith('change', listener)
  })

  it('ignora cambios posteriores del sistema en un tema explícito', () => {
    const { raiz, media, pinia, preferencias } = prepararEntorno()
    sincronizarPreferenciasVisuales(pinia)
    preferencias.cambiarTema('automatico')
    preferencias.cambiarTema('claro')
    media.cambiar(true)
    expect(raiz.clases).toContain('tema-claro')
    expect(raiz.clases).not.toContain('tema-oscuro')
  })

  it('cambia reactivamente la densidad', () => {
    const { raiz, pinia, preferencias } = prepararEntorno()
    sincronizarPreferenciasVisuales(pinia)
    preferencias.cambiarDensidad('amplia')
    expect(raiz.clases).toContain('densidad-amplia')
    expect(raiz.clases).not.toContain('densidad-compacta')
  })

  it('conserva las clases de tema cuando cambia la densidad', () => {
    const { raiz, pinia, preferencias } = prepararEntorno()
    sincronizarPreferenciasVisuales(pinia)
    preferencias.cambiarTema('oscuro')
    preferencias.cambiarDensidad('normal')
    expect(raiz.clases).toContain('tema-oscuro')
    expect(raiz.clases).toContain('densidad-normal')
  })

  it('conserva la clase de densidad cuando cambia el tema', () => {
    const { raiz, pinia, preferencias } = prepararEntorno()
    sincronizarPreferenciasVisuales(pinia)
    preferencias.cambiarDensidad('amplia')
    preferencias.cambiarTema('oscuro')
    expect(raiz.clases).toContain('densidad-amplia')
    expect(raiz.clases).toContain('tema-oscuro')
  })

  it('conserva las clases ajenas al sincronizar', () => {
    const { raiz, pinia, preferencias } = prepararEntorno()
    sincronizarPreferenciasVisuales(pinia)
    preferencias.cambiarTema('oscuro')
    preferencias.cambiarDensidad('normal')
    expect(raiz.clases).toContain('clase-ajena')
  })

  it('reinicializa sin duplicar observadores de densidad', () => {
    const { raiz, pinia, preferencias } = prepararEntorno()
    sincronizarPreferenciasVisuales(pinia)
    sincronizarPreferenciasVisuales(pinia)
    raiz.agregar.mockClear()
    preferencias.cambiarDensidad('normal')
    expect(raiz.agregar).toHaveBeenCalledTimes(1)
  })

  it('reinicializa sin duplicar listeners del sistema', () => {
    const { media, pinia, preferencias } = prepararEntorno()
    preferencias.cambiarTema('automatico')
    sincronizarPreferenciasVisuales(pinia)
    sincronizarPreferenciasVisuales(pinia)
    expect(media.listeners.size).toBe(1)
    expect(media.addEventListener).toHaveBeenCalledTimes(2)
    expect(media.removeEventListener).toHaveBeenCalledTimes(1)
  })

  it('limpia observadores y listener sin retirar las clases aplicadas', () => {
    const { raiz, media, pinia, preferencias } = prepararEntorno()
    const detener = sincronizarPreferenciasVisuales(pinia)
    preferencias.cambiarTema('automatico')
    detener()
    const clasesAlDetener = new Set(raiz.clases)
    preferencias.cambiarDensidad('amplia')
    media.cambiar(true)
    expect(raiz.clases).toEqual(clasesAlDetener)
    expect(media.listeners.size).toBe(0)
  })

  it('permite detener la sincronización repetidamente', () => {
    const { pinia } = prepararEntorno()
    const detener = sincronizarPreferenciasVisuales(pinia)
    expect(() => {
      detener()
      detener()
      detenerSincronizacionVisual()
      detenerSincronizacionVisual()
    }).not.toThrow()
  })

  it('resuelve automático de forma segura cuando matchMedia no está disponible', () => {
    const { raiz, matchMedia, pinia, preferencias } = prepararEntorno({ matchMediaDisponible: false })
    preferencias.cambiarTema('automatico')
    expect(() => sincronizarPreferenciasVisuales(pinia)).not.toThrow()
    expect(raiz.clases).toContain('tema-claro')
    expect(matchMedia).not.toHaveBeenCalled()
  })

  it('restablece tema y densidad predeterminados mediante la acción existente', () => {
    const { raiz, pinia, preferencias } = prepararEntorno()
    sincronizarPreferenciasVisuales(pinia)
    preferencias.cambiarTema('oscuro')
    preferencias.cambiarDensidad('amplia')
    preferencias.restablecerPreferencias()
    expect(preferencias.tema).toBe('claro')
    expect(preferencias.densidad).toBe('compacta')
    expect(raiz.clases).toContain('tema-claro')
    expect(raiz.clases).toContain('densidad-compacta')
  })
})
