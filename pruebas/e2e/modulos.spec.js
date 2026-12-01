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

test('el permiso general de Inventario no habilita subsecciones ni enlaces', async ({ page }) => {
  await page.goto('/inventario')
  const vista = page.getByTestId('vista-inventario')
  await expect(vista.getByRole('heading', { name: 'Inventario', exact: true })).toBeVisible()
  await expect(vista).toContainText('No hay secciones autorizadas para el contexto activo.')
  await expect(vista.getByRole('navigation')).toHaveCount(0)
  await expect(vista.getByRole('link')).toHaveCount(0)
  await page.goto('/inventario/partes')
  await expect(page).toHaveURL('/acceso-denegado')
})
