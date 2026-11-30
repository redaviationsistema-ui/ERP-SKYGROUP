import { beforeEach, describe, expect, it } from 'vitest'
import { computed } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { useAlmacenPreferencias } from '../../src/almacenes/preferencias.almacen.js'
import { useAlmacenSesion } from '../../src/almacenes/sesion.almacen.js'
import { useFormatosRegionales } from '../../src/compartido/composables/useFormatosRegionales.js'

beforeEach(() => setActivePinia(createPinia()))

describe('useFormatosRegionales', () => {
  it('expone idioma predeterminado y las doce funciones de formato', () => {
    const formatos = useFormatosRegionales()
    expect(formatos.idioma.value).toBe('es-MX')
    for (const nombre of ['formatearNumero', 'formatearEntero', 'formatearDecimal', 'formatearMoneda', 'formatearPorcentaje', 'formatearFecha', 'formatearFechaCorta', 'formatearFechaLarga', 'formatearHora', 'formatearFechaHora', 'formatearHoraCalendario', 'esZonaHorariaValida']) {
      expect(typeof formatos[nombre]).toBe('function')
    }
  })

  it('reutiliza todos los formateadores numéricos y monetarios con idioma reactivo', () => {
    const formatos = useFormatosRegionales()
    expect(formatos.formatearNumero(1234.5)).toBe('1,234.5')
    expect(formatos.formatearEntero(1234.8)).toBe('1,235')
    expect(formatos.formatearDecimal(12.3, 2)).toBe('12.30')
    expect(formatos.formatearMoneda(10, 'USD')).toContain('USD')
    expect(formatos.formatearPorcentaje(0.15)).toBe('15%')
    useAlmacenPreferencias().cambiarIdioma('en-US')
    expect(formatos.formatearDecimal(1234.5, 1)).toBe('1,234.5')
    expect(formatos.formatearMoneda(10, 'USD')).toContain('USD')
    useAlmacenPreferencias().cambiarIdioma('es-MX')
    expect(formatos.idioma.value).toBe('es-MX')
  })

  it('reutiliza formatos de calendario, instantes y horas independientes', () => {
    const formatos = useFormatosRegionales()
    expect(formatos.formatearFecha('2026-11-27')).toBe('27 nov 2026')
    expect(formatos.formatearFechaCorta('2026-11-27')).toContain('27')
    expect(formatos.formatearFechaLarga('2026-11-27')).toContain('noviembre')
    expect(formatos.formatearHora('2026-11-27T18:30:00Z')).toBe(new Intl.DateTimeFormat('es-MX', { timeStyle: 'short', timeZone: 'UTC' }).format(new Date('2026-11-27T18:30:00Z')))
    expect(formatos.formatearFechaHora('2026-11-27T18:30:00Z')).toContain('2026')
    expect(formatos.formatearHoraCalendario('14:30')).toBe('14:30')
    expect(formatos.esZonaHorariaValida('UTC')).toBe(true)
  })

  it('actualiza propiedades computed al cambiar idioma y regresar a español', () => {
    const preferencias = useAlmacenPreferencias()
    const formatos = useFormatosRegionales()
    const importeFormateado = computed(() => formatos.formatearMoneda(1250000.5, 'USD'))
    const fechaFormateada = computed(() => formatos.formatearFechaLarga('2026-11-27'))
    expect(fechaFormateada.value).toContain('noviembre')
    preferencias.cambiarIdioma('en-US')
    expect(fechaFormateada.value).toContain('November')
    expect(importeFormateado.value).toContain('USD')
    preferencias.cambiarIdioma('es-MX')
    expect(fechaFormateada.value).toContain('noviembre')
  })

  it('conserva moneda, zona horaria e insumos originales; propaga errores de opciones', () => {
    const formatos = useFormatosRegionales()
    const fecha = new Date('2026-11-27T18:30:00Z')
    const copia = fecha.getTime()
    expect(formatos.formatearFechaHora('2026-11-27T18:30:00Z', 'America/Los_Angeles')).not.toBe(formatos.formatearFechaHora('2026-11-27T18:30:00Z', 'UTC'))
    expect(formatos.formatearHora(fecha, 'UTC')).not.toBe('—')
    expect(fecha.getTime()).toBe(copia)
    expect(formatos.formatearNumero('12')).toBe('—')
    expect(() => formatos.formatearMoneda(1, 'bad')).toThrow(RangeError)
    expect(() => formatos.formatearFecha('2026-11-27', 'invalid-style')).toThrow(RangeError)
  })

  it('mantiene idioma independiente en instancias Pinia aisladas', () => {
    const formatosEs = useFormatosRegionales()
    const piniaIngles = createPinia()
    setActivePinia(piniaIngles)
    const formatosEn = useFormatosRegionales()
    useAlmacenPreferencias(piniaIngles).cambiarIdioma('en-US')
    expect(formatosEs.idioma.value).toBe('es-MX')
    expect(formatosEn.idioma.value).toBe('en-US')
    expect(formatosEn.formatearFechaLarga('2026-11-27')).toContain('November')
  })

  it('usa moneda y zona horaria del contexto empresarial confirmado como valores predeterminados', () => {
    const sesion = useAlmacenSesion()
    sesion.$patch({
      usuario: { id: 'usuario-1', permisos: [], roles: [] },
      sesion: { autenticada: true, contextoEmpresarial: { empresaId: 'empresa-1', moneda: 'CAD', zonaHoraria: 'America/Los_Angeles' } },
      estado: 'autenticada',
    })
    const formatos = useFormatosRegionales()
    expect(formatos.monedaActiva.value).toBe('CAD')
    expect(formatos.zonaHorariaActiva.value).toBe('America/Los_Angeles')
    expect(formatos.formatearMoneda(10)).toContain('CAD')
    expect(formatos.formatearHora('2026-11-27T18:30:00Z')).toBe(
      new Intl.DateTimeFormat('es-MX', { timeStyle: 'short', timeZone: 'America/Los_Angeles' }).format(new Date('2026-11-27T18:30:00Z')),
    )
  })
})
