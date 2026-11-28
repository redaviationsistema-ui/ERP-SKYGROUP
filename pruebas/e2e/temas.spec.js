import { expect, test } from '@playwright/test'

const obtenerColores = (page) => page.evaluate(() => {
  const raiz = getComputedStyle(document.documentElement)
  const panel = getComputedStyle(document.querySelector('.panel-inicio'))
  const boton = getComputedStyle(document.querySelector('.diagnostico-primevue .p-button'))
  const tituloTokens = getComputedStyle(document.querySelector('[data-testid="tokens-visuales"] h2'))

  return {
    colorEsquema: raiz.colorScheme,
    fondo: raiz.getPropertyValue('--erp-color-fondo').trim(),
    superficie: raiz.getPropertyValue('--erp-color-superficie').trim(),
    texto: raiz.getPropertyValue('--erp-color-texto').trim(),
    colorPanel: panel.color,
    fondoPanel: panel.backgroundColor,
    fondoBoton: boton.backgroundColor,
    subrayadoTailwind: tituloTokens.textDecorationLine,
  }
})

const contraste = (primerPlano, fondo) => {
  const canal = (valor) => {
    const normalizado = valor / 255
    return normalizado <= 0.04045 ? normalizado / 12.92 : ((normalizado + 0.055) / 1.055) ** 2.4
  }
  const luminancia = (color) => {
    let canales
    if (color.startsWith('#')) {
      let hexadecimal = color.slice(1)
      if (hexadecimal.length === 3) hexadecimal = [...hexadecimal].map((caracter) => caracter + caracter).join('')
      canales = [0, 2, 4].map((indice) => parseInt(hexadecimal.slice(indice, indice + 2), 16))
    } else {
      canales = color.match(/[\d.]+/g).slice(0, 3).map(Number)
    }
    const [rojo, verde, azul] = canales
    return 0.2126 * canal(rojo) + 0.7152 * canal(verde) + 0.0722 * canal(azul)
  }
  const [claro, oscuro] = [luminancia(primerPlano), luminancia(fondo)].sort((a, b) => b - a)
  return (claro + 0.05) / (oscuro + 0.05)
}

test('renderiza el tema claro predeterminado y sus tokens', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.panel-inicio')).toBeVisible()
  const colores = await obtenerColores(page)

  expect(colores).toMatchObject({
    colorEsquema: 'light',
    fondo: '#f1f5f9',
    superficie: '#fff',
    texto: '#1e293b',
    colorPanel: 'rgb(30, 41, 59)',
    fondoPanel: 'rgb(255, 255, 255)',
    subrayadoTailwind: 'none',
  })
  const tokens = await page.evaluate(() => {
    const raiz = getComputedStyle(document.documentElement)
    return {
      superficie: raiz.getPropertyValue('--erp-color-superficie').trim(),
      primario: raiz.getPropertyValue('--erp-color-primario').trim(),
      textoSobrePrimario: raiz.getPropertyValue('--erp-color-texto-sobre-primario').trim(),
      navegacion: raiz.getPropertyValue('--erp-color-navegacion').trim(),
      textoSobreNavegacion: raiz.getPropertyValue('--erp-color-texto-sobre-navegacion').trim(),
    }
  })
  expect(contraste(tokens.textoSobrePrimario, tokens.primario)).toBeGreaterThanOrEqual(4.5)
  expect(contraste(tokens.textoSobreNavegacion, tokens.navegacion)).toBeGreaterThanOrEqual(4.5)
  expect(await page.locator('html').evaluate((elemento) => elemento.classList.contains('tema-oscuro'))).toBe(false)
  await expect(page.getByTestId('tokens-visuales')).toBeVisible()
  await expect(page.getByTestId('diagnostico-iconografia').locator('svg').first()).toBeVisible()
})

test('aplica oscuro por clase controlada y activa tokens ERP, Aura y Tailwind', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.panel-inicio')).toBeVisible()
  const boton = page.getByRole('button', { name: 'Probar componente' })
  const fondoBotonClaro = await boton.evaluate((elemento) => getComputedStyle(elemento).backgroundColor)

  await page.evaluate(() => document.documentElement.classList.add('tema-oscuro'))
  await page.mouse.move(0, 0)
  await expect.poll(() => boton.evaluate((elemento) => getComputedStyle(elemento).backgroundColor))
    .not.toBe(fondoBotonClaro)
  await expect.poll(async () => {
    const coloresAura = await boton.evaluate((elemento) => ({
      texto: getComputedStyle(elemento).color,
      fondo: getComputedStyle(elemento).backgroundColor,
    }))
    return contraste(coloresAura.texto, coloresAura.fondo)
  }).toBeGreaterThanOrEqual(4.5)
  const colores = await obtenerColores(page)
  expect(colores).toMatchObject({
    colorEsquema: 'dark',
    fondo: '#0f172a',
    superficie: '#1e293b',
    texto: '#f1f5f9',
    colorPanel: 'rgb(241, 245, 249)',
    fondoPanel: 'rgb(30, 41, 59)',
    subrayadoTailwind: 'underline',
  })
  const contrasteAura = await boton.evaluate((elemento) => ({
    texto: getComputedStyle(elemento).color,
    fondo: getComputedStyle(elemento).backgroundColor,
  }))
  expect(contraste(contrasteAura.texto, contrasteAura.fondo)).toBeGreaterThanOrEqual(4.5)

  const legibilidad = await page.evaluate(() => {
    const raiz = getComputedStyle(document.documentElement)
    const superficie = raiz.getPropertyValue('--erp-color-superficie').trim()
    const coloresEstado = ['correcto', 'advertencia', 'error', 'informacion']
      .map((estado) => raiz.getPropertyValue(`--erp-color-${estado}`).trim())
    const selector = document.querySelector('.selector-idioma__control')
    selector.focus()
    const foco = getComputedStyle(selector)
    return {
      texto: getComputedStyle(document.querySelector('.panel-inicio')).color,
      fondo: getComputedStyle(document.querySelector('.panel-inicio')).backgroundColor,
      estados: coloresEstado,
      textoSobrePrimario: raiz.getPropertyValue('--erp-color-texto-sobre-primario').trim(),
      primario: raiz.getPropertyValue('--erp-color-primario').trim(),
      textoSobreNavegacion: raiz.getPropertyValue('--erp-color-texto-sobre-navegacion').trim(),
      navegacion: raiz.getPropertyValue('--erp-color-navegacion').trim(),
      bordeControl: foco.borderTopColor,
      foco: { ancho: foco.outlineWidth, estilo: foco.outlineStyle, color: foco.outlineColor },
      controles: [...document.querySelectorAll('.controles select')].length,
    }
  })
  expect(contraste(legibilidad.texto, legibilidad.fondo)).toBeGreaterThanOrEqual(4.5)
  for (const color of legibilidad.estados) expect(contraste(color, legibilidad.fondo)).toBeGreaterThanOrEqual(4.5)
  expect(contraste(legibilidad.textoSobrePrimario, legibilidad.primario)).toBeGreaterThanOrEqual(4.5)
  expect(contraste(legibilidad.textoSobreNavegacion, legibilidad.navegacion)).toBeGreaterThanOrEqual(4.5)
  expect(contraste(legibilidad.bordeControl, legibilidad.fondo)).toBeGreaterThanOrEqual(3)
  expect(legibilidad.foco).toMatchObject({ ancho: '2px', estilo: 'solid' })
  expect(legibilidad.controles).toBeGreaterThan(0)

  await expect(page.getByTestId('diagnostico-iconografia').locator('svg').first()).toBeVisible()
  await boton.click()
  await expect(page.getByRole('status')).toHaveText('Interacciones: 1')
})

test('restaura estilos claros al quitar la clase oscura', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.panel-inicio')).toBeVisible()
  await page.evaluate(() => {
    document.documentElement.classList.add('otra-clase', 'tema-oscuro')
    document.documentElement.classList.remove('tema-oscuro')
    document.documentElement.classList.add('tema-claro')
  })

  const colores = await obtenerColores(page)
  expect(colores).toMatchObject({
    colorEsquema: 'light',
    fondo: '#f1f5f9',
    superficie: '#fff',
  })
  expect(await page.locator('html').evaluate((elemento) => elemento.classList.contains('otra-clase'))).toBe(true)
  await expect(page.getByRole('button', { name: 'Probar componente' })).toBeEnabled()
})
