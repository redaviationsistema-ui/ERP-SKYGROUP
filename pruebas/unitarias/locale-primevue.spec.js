import { afterEach, describe, expect, it } from 'vitest'
import { defaultOptions } from 'primevue/config'
import {
  actualizarLocalePrimeVue,
  registrarActualizadorLocalePrimeVue,
} from '@/aplicacion/complementos/primevue'
import { LOCALES_PRIMEVUE, obtenerLocalePrimeVue } from '@/idiomas/primevue'

let detenerActualizador = null

afterEach(() => {
  detenerActualizador?.()
  detenerActualizador = null
})

function obtenerRutas(valor, prefijo = '') {
  return Object.entries(valor).flatMap(([clave, contenido]) => {
    const ruta = prefijo ? `${prefijo}.${clave}` : clave
    return contenido && typeof contenido === 'object' && !Array.isArray(contenido)
      ? obtenerRutas(contenido, ruta)
      : [ruta]
  }).sort()
}

function compararTipos(valor, contrato) {
  if (Array.isArray(contrato)) {
    expect(Array.isArray(valor)).toBe(true)
    expect(valor).toHaveLength(contrato.length)
    contrato.forEach((elemento, indice) => compararTipos(valor[indice], elemento))
    return
  }
  if (contrato && typeof contrato === 'object') {
    expect(valor).toEqual(expect.any(Object))
    for (const clave of Object.keys(contrato)) compararTipos(valor[clave], contrato[clave])
    return
  }
  expect(typeof valor).toBe(typeof contrato)
}

function obtenerMarcadores(valor, prefijo = '') {
  return Object.entries(valor).flatMap(([clave, contenido]) => {
    const ruta = prefijo ? `${prefijo}.${clave}` : clave
    if (contenido && typeof contenido === 'object') return obtenerMarcadores(contenido, ruta)
    return [...String(contenido).matchAll(/\{[^}]+\}/g)].map(([marcador]) => `${ruta}:${marcador}`)
  }).sort()
}

function obtenerTextos(valor) {
  return Object.values(valor).flatMap((contenido) => {
    if (Array.isArray(contenido)) return contenido.flatMap(obtenerTextos)
    if (contenido && typeof contenido === 'object') return obtenerTextos(contenido)
    return typeof contenido === 'string' ? [contenido] : []
  })
}

describe('obtenerLocalePrimeVue', () => {
  it('devuelve el locale es-MX', () => {
    expect(obtenerLocalePrimeVue('es-MX').today).toBe('Hoy')
  })

  it('devuelve el locale en-US', () => {
    expect(obtenerLocalePrimeVue('en-US').today).toBe('Today')
  })

  it('usa español para un idioma inválido', () => {
    expect(obtenerLocalePrimeVue('fr-FR').today).toBe('Hoy')
  })

  it('usa español para null', () => {
    expect(obtenerLocalePrimeVue(null).today).toBe('Hoy')
  })

  it('usa español para undefined', () => {
    expect(obtenerLocalePrimeVue(undefined).today).toBe('Hoy')
  })

  it('mantiene paridad exacta de claves con el contrato PrimeVue instalado', () => {
    const clavesContrato = obtenerRutas(defaultOptions.locale)
    expect(obtenerRutas(LOCALES_PRIMEVUE['es-MX'])).toEqual(clavesContrato)
    expect(obtenerRutas(LOCALES_PRIMEVUE['en-US'])).toEqual(clavesContrato)
  })

  it('mantiene tipos compatibles con PrimeVue en ambos locales', () => {
    for (const idioma of ['es-MX', 'en-US']) {
      compararTipos(LOCALES_PRIMEVUE[idioma], defaultOptions.locale)
    }
  })

  it('incluye siete días correctamente ordenados', () => {
    const locale = obtenerLocalePrimeVue('es-MX')
    expect(locale.dayNames).toHaveLength(7)
    expect(locale.dayNames[0]).toBe('domingo')
    expect(locale.dayNames[6]).toBe('sábado')
    expect(locale.dayNamesShort).toHaveLength(7)
    expect(locale.dayNamesMin).toHaveLength(7)
  })

  it('incluye doce meses correctamente ordenados', () => {
    const locale = obtenerLocalePrimeVue('es-MX')
    expect(locale.monthNames).toHaveLength(12)
    expect(locale.monthNames[0]).toBe('enero')
    expect(locale.monthNames[8]).toBe('septiembre')
    expect(locale.monthNames[11]).toBe('diciembre')
    expect(locale.monthNamesShort).toHaveLength(12)
  })

  it('incluye todas las etiquetas accesibles del contrato instalado', () => {
    const clavesAria = Object.keys(defaultOptions.locale.aria).sort()
    expect(Object.keys(obtenerLocalePrimeVue('es-MX').aria).sort()).toEqual(clavesAria)
    expect(Object.keys(obtenerLocalePrimeVue('en-US').aria).sort()).toEqual(clavesAria)
    expect(LOCALES_PRIMEVUE['es-MX'].aria.nextPageLabel).toBe('Página siguiente')
    expect(LOCALES_PRIMEVUE['en-US'].aria.nextPageLabel).toBe('Next page')
  })

  it('conserva los marcadores de interpolación definidos por PrimeVue', () => {
    const marcadoresContrato = obtenerMarcadores(defaultOptions.locale)
    expect(obtenerMarcadores(LOCALES_PRIMEVUE['es-MX'])).toEqual(marcadoresContrato)
    expect(obtenerMarcadores(LOCALES_PRIMEVUE['en-US'])).toEqual(marcadoresContrato)
  })

  it('no contiene textos vacíos en las claves de PrimeVue', () => {
    for (const idioma of ['es-MX', 'en-US']) {
      expect(obtenerTextos(LOCALES_PRIMEVUE[idioma]).every((texto) => texto.trim().length > 0)).toBe(true)
    }
  })

  it('devuelve copias independientes sin modificar los diccionarios originales', () => {
    const locale = obtenerLocalePrimeVue('es-MX')
    locale.aria.nextPageLabel = 'Texto alterado'
    locale.dayNames[0] = 'Texto alterado'
    expect(LOCALES_PRIMEVUE['es-MX'].aria.nextPageLabel).toBe('Página siguiente')
    expect(LOCALES_PRIMEVUE['es-MX'].dayNames[0]).toBe('domingo')
  })

  it('actualiza la configuración registrada y libera el acceso al desmontarla', () => {
    let localeAplicado = null
    detenerActualizador = registrarActualizadorLocalePrimeVue((locale) => {
      localeAplicado = locale
    })
    expect(localeAplicado.today).toBe('Hoy')
    expect(actualizarLocalePrimeVue('en-US')).toBe(true)
    expect(localeAplicado.today).toBe('Today')
    detenerActualizador()
    detenerActualizador = null
    expect(actualizarLocalePrimeVue('es-MX')).toBe(false)
  })
})
