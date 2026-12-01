import { expect, test } from '@playwright/test'

const obtenerModulo = (pagina, id) => pagina.getByTestId('navegacion-modulos').locator(`[data-modulo-id="${id}"]`)

test('muestra los 14 módulos navegables con grupo y estado', async ({ page }) => {
  await page.goto('/')

  const registro = page.getByTestId('registro-modulos')
  await expect(registro).toBeVisible()
  await expect(registro.locator('[data-modulo-id]')).toHaveCount(14)
  await expect(obtenerModulo(page, 'ventas')).toContainText('Ventas')
  await expect(obtenerModulo(page, 'ventas')).toContainText('Pendiente')
  await expect(obtenerModulo(page, 'pdf')).toHaveCount(0)
  await expect(obtenerModulo(page, 'autenticacion')).toHaveCount(0)
})

test('actualiza títulos y estados al cambiar el idioma', async ({ page }) => {
  await page.goto('/')

  const selectorIdioma = page.getByRole('combobox', { name: 'Idioma', exact: true })
  const registro = page.getByTestId('registro-modulos')
  await expect(registro.locator('[data-modulo-id]')).toHaveCount(14)
  await selectorIdioma.selectOption('en-US')

  await expect(page.locator('html')).toHaveAttribute('lang', 'en-US')
  await expect(registro.getByRole('heading', { name: 'Business modules' })).toBeVisible()
  await expect(obtenerModulo(page, 'ventas')).toContainText('Sales')
  await expect(obtenerModulo(page, 'ventas')).toContainText('Pending')
})
