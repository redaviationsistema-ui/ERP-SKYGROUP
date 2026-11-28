import { expect, test } from '@playwright/test'

test('registra PrimeVue, aplica Aura y permite usar Button', async ({ page }) => {
  const errores = []
  page.on('pageerror', (error) => errores.push(error.message))

  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Diagnóstico de PrimeVue' })).toBeVisible()

  const boton = page.getByRole('button', { name: 'Probar componente' })
  await expect(boton).toBeVisible()
  await expect(boton).toHaveClass(/p-button/)
  await expect.poll(() => page.evaluate(() => {
    const raiz = getComputedStyle(document.documentElement)
    const control = getComputedStyle(document.querySelector('.diagnostico-primevue .p-button'))

    return {
      tokenPrimario: raiz.getPropertyValue('--p-primary-color').trim(),
      fondoBoton: control.backgroundColor,
      radioBorde: control.borderRadius,
    }
  })).toMatchObject({
    tokenPrimario: expect.stringMatching(/.+/),
  })
  await expect.poll(() => page.locator('.diagnostico-primevue .p-button').evaluate((element) => {
    const estilo = getComputedStyle(element)
    return estilo.backgroundColor !== 'rgba(0, 0, 0, 0)' && estilo.borderRadius !== '0px'
  })).toBe(true)
  await expect(page.getByRole('status')).toHaveText('Interacciones: 0')

  await boton.click()
  await expect(page.getByRole('status')).toHaveText('Interacciones: 1')
  expect(errores).toEqual([])
})

test('mantiene el botón y contador traducidos al cambiar idioma', async ({ page }) => {
  await page.goto('/')

  const selector = page.getByRole('combobox', { name: 'Idioma', exact: true })
  const botonEspanol = page.getByRole('button', { name: 'Probar componente' })
  await botonEspanol.click()
  await expect(page.getByRole('status')).toHaveText('Interacciones: 1')

  await selector.selectOption('en-US')
  await expect(page.getByRole('heading', { name: 'PrimeVue diagnostics' })).toBeVisible()
  const botonIngles = page.getByRole('button', { name: 'Test component' })
  await expect(botonIngles).toBeVisible()
  await expect(page.getByRole('status')).toHaveText('Interactions: 1')
  await botonIngles.click()
  await expect(page.getByRole('status')).toHaveText('Interactions: 2')

  await page.getByRole('combobox', { name: 'Language', exact: true }).selectOption('es-MX')
  await expect(page.getByRole('heading', { name: 'Diagnóstico de PrimeVue' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Probar componente' })).toBeVisible()
  await expect(page.getByRole('status')).toHaveText('Interacciones: 2')
})
