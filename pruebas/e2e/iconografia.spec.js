import { expect, test } from '@playwright/test'

test('renderiza varios SVG con dimensiones, trazo y sin errores', async ({ page }) => {
  const errores = []
  page.on('pageerror', (error) => errores.push(error.message))

  await page.goto('/')
  const seccion = page.getByTestId('diagnostico-iconografia')
  await expect(seccion.getByRole('heading', { name: 'Diagnóstico de iconografía' })).toBeVisible()

  const iconos = seccion.locator('svg')
  await expect(iconos).toHaveCount(9)
  const panel = iconos.first()
  await expect(panel).toBeVisible()
  await expect(panel).toHaveAttribute('width', '20')
  await expect(panel).toHaveAttribute('height', '20')
  await expect(panel).toHaveAttribute('stroke-width', '1.75')
  await expect(panel).toHaveAttribute('stroke', 'currentColor')
  expect(errores).toEqual([])
})

test('aplica el contrato accesible sin hacer enfocables los SVG decorativos', async ({ page }) => {
  await page.goto('/')
  const seccion = page.getByTestId('diagnostico-iconografia')
  const decorativos = seccion.locator('svg[aria-hidden="true"]')
  await expect(decorativos).toHaveCount(6)
  await expect(seccion.getByRole('img', { name: 'Panel de control', exact: true })).toBeVisible()
  await expect(seccion.getByRole('img', { name: 'Aprobado', exact: true })).toBeVisible()
  await expect(seccion.getByRole('img', { name: 'Pendiente', exact: true })).toBeVisible()

  const boton = seccion.getByRole('button', { name: 'Guardar', exact: true })
  await expect(boton).toBeVisible()
  await expect(boton.locator('svg')).toHaveAttribute('aria-hidden', 'true')
  const indicesDeFoco = await seccion.locator('svg').evaluateAll((elementos) => elementos.map((elemento) => elemento.tabIndex))
  expect(indicesDeFoco).toEqual(Array(9).fill(-1))
})

test('integra Lucide con PrimeVue y conserva Tailwind e internacionalización', async ({ page }) => {
  await page.goto('/')
  const seccion = page.getByTestId('diagnostico-iconografia')
  const boton = seccion.getByRole('button', { name: 'Guardar', exact: true })
  const contador = seccion.getByTestId('contador-iconografia')

  await expect(boton).toHaveClass(/p-button/)
  await expect(seccion.locator('.grid').first()).toHaveCSS('display', 'grid')
  await boton.click()
  await expect(contador).toHaveText('Interacciones: 1')

  await expect(seccion.getByRole('img', { name: 'Panel de control', exact: true })).toBeVisible()

  const selector = page.getByRole('combobox', { name: 'Idioma', exact: true })
  await expect(selector).toBeVisible()
  await selector.selectOption('en-US')
  await expect(page.getByTestId('diagnostico-iconografia').getByRole('heading', { name: 'Iconography diagnostics' })).toBeVisible()
  await expect(page.getByTestId('diagnostico-iconografia').getByRole('img', { name: 'Dashboard', exact: true })).toBeVisible()
  await expect(page.getByTestId('diagnostico-iconografia').getByRole('button', { name: 'Save', exact: true }).locator('svg')).toBeVisible()
  await expect(contador).toHaveText('Interactions: 1')
})
