import { expect, test } from '@playwright/test'

test('publica variables ERP y las consume en la sección de diagnóstico', async ({ page }) => {
  await page.goto('/')

  const seccion = page.getByTestId('tokens-visuales')
  await expect(seccion.getByRole('heading', { name: 'Diagnóstico de tokens visuales' })).toBeVisible()

  const valoresRaiz = await page.evaluate(() => {
    const estilo = getComputedStyle(document.documentElement)
    const colores = [
      '--erp-color-primario',
      '--erp-color-superficie',
      '--erp-color-texto',
      '--erp-color-borde',
      '--erp-color-correcto',
      '--erp-color-advertencia',
      '--erp-color-error',
      '--erp-color-informacion',
    ]
    const valoresColor = Object.fromEntries(colores.map((nombre) => {
      const muestra = document.createElement('span')
      muestra.style.color = `var(${nombre})`
      document.body.append(muestra)
      const valor = getComputedStyle(muestra).color
      muestra.remove()
      return [nombre, valor]
    }))

    return {
      colores: valoresColor,
      espacio: estilo.getPropertyValue('--erp-espacio-4').trim(),
      radio: estilo.getPropertyValue('--erp-radio-md').trim(),
    }
  })

  expect(valoresRaiz).toEqual({
    colores: {
      '--erp-color-primario': 'rgb(30, 58, 95)',
      '--erp-color-superficie': 'rgb(255, 255, 255)',
      '--erp-color-texto': 'rgb(30, 41, 59)',
      '--erp-color-borde': 'rgb(226, 232, 240)',
      '--erp-color-correcto': 'rgb(21, 128, 61)',
      '--erp-color-advertencia': 'rgb(180, 83, 9)',
      '--erp-color-error': 'rgb(185, 28, 28)',
      '--erp-color-informacion': 'rgb(3, 105, 161)',
    },
    espacio: '16px',
    radio: '6px',
  })

  const estilosDeMuestra = await seccion.evaluate((elemento) => {
    const estilo = (selector) => getComputedStyle(elemento.querySelector(selector))
    return {
      primario: estilo('.muestra-token__color--primario').backgroundColor,
      superficie: estilo('.muestra-token__color--superficie').backgroundColor,
      texto: estilo('.muestra-token__color--texto').color,
      borde: estilo('.muestra-token__color--borde').borderTopColor,
      correcto: estilo('.muestra-token__color--correcto').backgroundColor,
      advertencia: estilo('.muestra-token__color--advertencia').backgroundColor,
      error: estilo('.muestra-token__color--error').backgroundColor,
      ejemplo: {
        padding: getComputedStyle(elemento.querySelector('.muestra-espaciado-radio')).padding,
        borderRadius: getComputedStyle(elemento.querySelector('.muestra-espaciado-radio')).borderRadius,
      },
    }
  })

  expect(estilosDeMuestra).toEqual({
    primario: 'rgb(30, 58, 95)',
    superficie: 'rgb(255, 255, 255)',
    texto: 'rgb(30, 41, 59)',
    borde: 'rgb(226, 232, 240)',
    correcto: 'rgb(21, 128, 61)',
    advertencia: 'rgb(180, 83, 9)',
    error: 'rgb(185, 28, 28)',
    ejemplo: { padding: '16px', borderRadius: '6px' },
  })
})

test('conserva Aura, Tailwind, Lucide y los cambios de idioma', async ({ page }) => {
  const errores = []
  page.on('pageerror', (error) => errores.push(error.message))

  await page.goto('/')
  const botonPrimeVue = page.getByRole('button', { name: 'Probar componente' })
  await expect(botonPrimeVue).toHaveClass(/p-button/)
  await expect.poll(() => page.evaluate(() => ({
    tokenAura: getComputedStyle(document.documentElement).getPropertyValue('--p-primary-color').trim(),
    fondoBoton: getComputedStyle(document.querySelector('.diagnostico-primevue .p-button')).backgroundColor,
  }))).toMatchObject({
    tokenAura: expect.stringMatching(/.+/),
    fondoBoton: expect.stringMatching(/^rgb\(/),
  })

  await expect(page.getByTestId('rejilla-diagnostico-tailwind')).toHaveCSS('display', 'grid')
  await expect(page.getByTestId('diagnostico-iconografia').locator('svg').first()).toBeVisible()
  await botonPrimeVue.click()
  await expect(page.getByTestId('diagnostico-iconografia').getByRole('heading', { name: 'Diagnóstico de iconografía' })).toBeVisible()
  await expect(page.getByTestId('tokens-visuales').getByRole('heading', { name: 'Diagnóstico de tokens visuales' })).toBeVisible()

  await page.getByRole('combobox', { name: 'Idioma', exact: true }).selectOption('en-US')
  await expect(page.getByTestId('tokens-visuales').getByRole('heading', { name: 'Visual token diagnostics' })).toBeVisible()
  await expect(page.getByTestId('tokens-visuales').getByText('Primary color')).toBeVisible()
  await expect(page.getByTestId('diagnostico-iconografia').locator('svg').first()).toBeVisible()
  await expect(page.getByRole('combobox', { name: 'Language', exact: true })).toHaveValue('en-US')
  expect(errores).toEqual([])
})
