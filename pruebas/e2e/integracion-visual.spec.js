import { mkdir } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

const opciones = {
  claro: 'claro',
  oscuro: 'oscuro',
  automatico: 'automatico',
  compacta: 'compacta',
  normal: 'normal',
  amplia: 'amplia',
}

const combinacionesExplicitas = [
  ['claro', 'compacta'],
  ['claro', 'normal'],
  ['claro', 'amplia'],
  ['oscuro', 'compacta'],
  ['oscuro', 'normal'],
  ['oscuro', 'amplia'],
]

function selectorTema(page, nombre = 'Tema guardado') {
  return page.getByRole('combobox', { name: nombre, exact: true })
}

function selectorDensidad(page, nombre = 'Densidad guardada') {
  return page.getByRole('combobox', { name: nombre, exact: true })
}

async function seleccionar(page, tema, densidad) {
  await selectorTema(page).selectOption(tema)
  await selectorDensidad(page).selectOption(densidad)
}

async function leerEstadoVisual(page) {
  return page.evaluate(() => {
    const raiz = document.documentElement
    const estiloRaiz = getComputedStyle(raiz)
    const panel = document.querySelector('.panel-inicio')
    const campo = document.querySelector('.diagnostico-densidad__campo')
    const boton = document.querySelector('.diagnostico-densidad__boton')
    const fila = document.querySelector('.diagnostico-densidad__tabla tbody tr')
    return {
      clasesTema: [...raiz.classList].filter((clase) => ['tema-claro', 'tema-oscuro'].includes(clase)),
      clasesDensidad: [...raiz.classList].filter((clase) => ['densidad-compacta', 'densidad-normal', 'densidad-amplia'].includes(clase)),
      tema: estiloRaiz.colorScheme,
      fondoToken: estiloRaiz.getPropertyValue('--erp-color-fondo').trim(),
      alturaCampoToken: estiloRaiz.getPropertyValue('--erp-altura-campo').trim(),
      fondoPanel: getComputedStyle(panel).backgroundColor,
      textoPanel: getComputedStyle(panel).color,
      alturaCampo: campo.getBoundingClientRect().height,
      alturaBoton: boton.getBoundingClientRect().height,
      alturaFila: fila.getBoundingClientRect().height,
      separacion: estiloRaiz.getPropertyValue('--erp-separacion-elementos').trim(),
    }
  })
}

function contraste(primerPlano, fondo) {
  const canales = (color) => color.match(/[\d.]+/g).slice(0, 3).map(Number)
  const luminancia = (color) => {
    const [rojo, verde, azul] = canales(color).map((valor) => {
      const canal = valor / 255
      return canal <= 0.04045 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * rojo + 0.7152 * verde + 0.0722 * azul
  }
  const [claro, oscuro] = [luminancia(primerPlano), luminancia(fondo)].sort((a, b) => b - a)
  return (claro + 0.05) / (oscuro + 0.05)
}

for (const [tema, densidad] of combinacionesExplicitas) {
  test(`integra ${tema} con densidad ${densidad} mediante preferencias reales`, async ({ page }) => {
    await page.goto('/')
    await seleccionar(page, tema, densidad)
    await expect(selectorTema(page)).toHaveValue(tema)
    await expect(selectorDensidad(page)).toHaveValue(densidad)

    const estado = await leerEstadoVisual(page)
    const esOscuro = tema === 'oscuro'
    const dimensiones = {
      compacta: { campo: 32, boton: 32, fila: 36, separacion: '8px', token: '32px' },
      normal: { campo: 40, boton: 40, fila: 44, separacion: '12px', token: '40px' },
      amplia: { campo: 48, boton: 48, fila: 56, separacion: '16px', token: '48px' },
    }[densidad]

    expect(estado.clasesTema).toEqual([`tema-${tema}`])
    expect(estado.clasesDensidad).toEqual([`densidad-${densidad}`])
    expect(estado.tema).toBe(esOscuro ? 'dark' : 'light')
    expect(estado.fondoToken).toBe(esOscuro ? '#0f172a' : '#f1f5f9')
    expect(estado.fondoPanel).toBe(esOscuro ? 'rgb(30, 41, 59)' : 'rgb(255, 255, 255)')
    expect(estado.textoPanel).toBe(esOscuro ? 'rgb(241, 245, 249)' : 'rgb(30, 41, 59)')
    expect(estado.alturaCampoToken).toBe(dimensiones.token)
    expect(estado.alturaCampo).toBe(dimensiones.campo)
    expect(estado.alturaBoton).toBe(dimensiones.boton)
    expect(estado.alturaFila).toBe(dimensiones.fila)
    expect(estado.separacion).toBe(dimensiones.separacion)
    expect(contraste(estado.textoPanel, estado.fondoPanel)).toBeGreaterThanOrEqual(4.5)

    await expect(page.getByRole('textbox', { name: 'Campo de texto de ejemplo' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Botón de ejemplo' })).toBeEnabled()
    await page.getByRole('button', { name: 'Botón de ejemplo' }).click()
    await expect(page.getByTestId('estado-interacciones-densidad')).toHaveText('Interacciones de densidad: 1')
    await expect(page.getByRole('img', { name: 'Panel de control' })).toBeVisible()
    await expect(page.getByTestId('diagnostico-iconografia').locator('svg[aria-hidden="true"]').first()).toBeVisible()
  })
}

for (const densidad of ['compacta', 'normal', 'amplia']) {
  test(`resuelve automático en claro y oscuro con densidad ${densidad}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' })
    await page.goto('/')
    await seleccionar(page, 'automatico', densidad)
    await expect(selectorTema(page)).toHaveValue('automatico')
    await expect(page.locator('html')).toHaveClass(/tema-claro/)
    await expect(page.locator('html')).toHaveClass(new RegExp(`densidad-${densidad}`))

    await page.emulateMedia({ colorScheme: 'dark' })
    await expect(page.locator('html')).toHaveClass(/tema-oscuro/)
    await expect(page.locator('html')).not.toHaveClass(/tema-claro/)
    await expect(selectorTema(page)).toHaveValue('automatico')
    expect((await leerEstadoVisual(page)).fondoToken).toBe('#0f172a')

    await page.emulateMedia({ colorScheme: 'light' })
    await expect(page.locator('html')).toHaveClass(/tema-claro/)
    await expect(selectorTema(page)).toHaveValue('automatico')
  })
}

for (const idioma of ['es-MX', 'en-US']) {
  test(`mantiene controles visuales, formatos y navegación en ${idioma}`, async ({ page }) => {
    await page.goto('/')
    const selectorIdioma = page.getByRole('combobox', { name: 'Idioma', exact: true })
    await selectorIdioma.selectOption(idioma)
    const nombreTema = idioma === 'es-MX' ? 'Tema guardado' : 'Saved theme'
    const nombreDensidad = idioma === 'es-MX' ? 'Densidad guardada' : 'Saved density'
    await selectorTema(page, nombreTema).selectOption('oscuro')
    await selectorDensidad(page, nombreDensidad).selectOption('amplia')

    await expect(page.locator('html')).toHaveAttribute('lang', idioma)
    await expect(page).toHaveTitle(idioma === 'es-MX' ? 'Inicio | ERP Empresarial' : 'Home | Enterprise ERP')
    await expect(page.getByRole('textbox', { name: idioma === 'es-MX' ? 'Campo de texto de ejemplo' : 'Sample text field' })).toBeVisible()
    await expect(page.getByRole('button', { name: idioma === 'es-MX' ? 'Botón de ejemplo' : 'Sample button' })).toBeEnabled()
    await expect(page.locator('.formatos-regionales dd').nth(5)).toContainText(idioma === 'es-MX' ? '27 nov 2026' : 'Nov 27, 2026')
    await expect(page.getByTestId('rejilla-diagnostico-tailwind')).toBeVisible()
    await expect(page.getByTestId('diagnostico-iconografia').locator('svg').first()).toBeVisible()

    await page.goto('/integracion-visual-no-encontrada')
    await expect(page.locator('h1')).toHaveText(idioma === 'es-MX' ? 'Página no encontrada' : 'Page not found')
    await expect(page.locator('html')).toHaveClass(/tema-oscuro/)
    await expect(page.locator('html')).toHaveClass(/densidad-amplia/)
    await page.getByRole('link', { name: idioma === 'es-MX' ? 'Regresar al inicio' : 'Back to home' }).click()
    await expect(page.locator('html')).toHaveClass(/tema-oscuro/)
    await expect(page.locator('html')).toHaveClass(/densidad-amplia/)
  })
}

test('mantiene la vista completa sin desbordamientos a 375, 768 y 1440 px', async ({ page }) => {
  await page.goto('/')
  for (const ancho of [375, 768, 1440]) {
    await page.setViewportSize({ width: ancho, height: 900 })
    const tema = ancho === 768 ? 'oscuro' : 'claro'
    const densidad = ancho === 1440 ? 'amplia' : 'normal'
    await seleccionar(page, tema, densidad)
    const medidas = await page.evaluate(() => {
      const documento = document.documentElement
      const envoltura = document.querySelector('.diagnostico-densidad__tabla-contenedor')
      const tabla = document.querySelector('.diagnostico-densidad__tabla')
      const celdaLarga = tabla.querySelector('tbody tr:last-child td:last-child')
      return {
        anchoDocumento: documento.scrollWidth,
        anchoVentana: innerWidth,
        desplazamientoTabla: getComputedStyle(envoltura).overflowX,
        tablaPuedeDesplazarse: tabla.scrollWidth > envoltura.clientWidth,
        textoSinRecorte: getComputedStyle(celdaLarga).overflow !== 'hidden' && celdaLarga.scrollHeight <= celdaLarga.clientHeight,
        iconoVisible: document.querySelector('[data-testid="diagnostico-iconografia"] svg').getBoundingClientRect().width > 0,
      }
    })
    expect(medidas.anchoDocumento).toBeLessThanOrEqual(medidas.anchoVentana)
    expect(medidas.desplazamientoTabla).toBe('auto')
    if (medidas.tablaPuedeDesplazarse) expect(medidas.desplazamientoTabla).toBe('auto')
    expect(medidas.textoSinRecorte).toBe(true)
    expect(medidas.iconoVisible).toBe(true)
    await expect(page.getByRole('combobox', { name: 'Idioma', exact: true })).toBeVisible()
  }
})

test('aplica objetivos táctiles de 44px en un contexto móvil con puntero grueso', async ({ browser }) => {
  const contexto = await browser.newContext({
    viewport: { width: 375, height: 812 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
  })
  const page = await contexto.newPage()
  try {
    await page.goto('/')
    await expect(page.getByTestId('diagnostico-densidades')).toBeVisible()
    const condiciones = await page.evaluate(() => ({
      tactil: matchMedia('(pointer: coarse)').matches,
      campo: document.querySelector('.diagnostico-densidad__campo').getBoundingClientRect().height,
      boton: document.querySelector('.diagnostico-densidad__boton').getBoundingClientRect().height,
    }))
    expect(condiciones.tactil).toBe(true)
    expect(condiciones.campo).toBeGreaterThanOrEqual(44)
    expect(condiciones.boton).toBeGreaterThanOrEqual(44)
    await page.getByRole('textbox', { name: 'Campo de texto de ejemplo' }).fill('Prueba táctil')
    await page.getByRole('button', { name: 'Botón de ejemplo' }).tap()
    await expect(page.getByTestId('estado-interacciones-densidad')).toHaveText('Interacciones de densidad: 1')
  } finally {
    await contexto.close()
  }
})

test('genera capturas representativas para revisión visual automatizada', async ({ page, browser }) => {
  const directorio = 'test-results/evidencias'
  await mkdir(directorio, { recursive: true })
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/')

  const capturasEscritorio = [
    ['claro-compacto-escritorio', 'claro', 'compacta'],
    ['oscuro-compacto-escritorio', 'oscuro', 'compacta'],
    ['claro-amplio-escritorio', 'claro', 'amplia'],
    ['oscuro-amplio-escritorio', 'oscuro', 'amplia'],
  ]
  for (const [nombre, tema, densidad] of capturasEscritorio) {
    await seleccionar(page, tema, densidad)
    await expect(page.locator('html')).toHaveClass(new RegExp(`tema-${tema}`))
    await expect(page.locator('html')).toHaveClass(new RegExp(`densidad-${densidad}`))
    await page.screenshot({ path: `${directorio}/${nombre}.png`, fullPage: true })
  }

  const contextoMovil = await browser.newContext({
    viewport: { width: 375, height: 812 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
  })
  try {
    const paginaMovil = await contextoMovil.newPage()
    await paginaMovil.goto('http://127.0.0.1:5174/')
    for (const tema of ['claro', 'oscuro']) {
      await paginaMovil.getByRole('combobox', { name: 'Tema guardado', exact: true }).selectOption(tema)
      await expect(paginaMovil.locator('html')).toHaveClass(new RegExp(`tema-${tema}`))
      await paginaMovil.screenshot({ path: `${directorio}/${tema}-compacto-movil.png`, fullPage: true })
    }
  } finally {
    await contextoMovil.close()
  }
})
