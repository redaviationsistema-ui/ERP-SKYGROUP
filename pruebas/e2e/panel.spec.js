import { expect, test } from '@playwright/test'

test('muestra el panel, su contexto y los 14 widgets sin inventar métricas', async ({ page }) => {
  await page.goto('/panel')

  await expect(page.locator('.layout-empresarial')).toBeVisible()
  await expect(page.getByTestId('vista-panel')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1, name: 'Panel de control' })).toBeVisible()
  await expect(page.getByTestId('contexto-panel')).toContainText('Empresa de pruebas aislada')
  await expect(page.getByTestId('contexto-panel')).toContainText('Sucursal de pruebas')
  await expect(page.getByTestId('contexto-panel')).toContainText('Contexto confirmado')
  await expect(page.getByTestId('seccion-panel-indicadores').getByTestId('widget-panel')).toHaveCount(6)
  await expect(page.getByTestId('seccion-panel-accesos').getByTestId('widget-panel')).toHaveCount(1)
  await expect(page.getByTestId('seccion-panel-resumenes').getByTestId('widget-panel')).toHaveCount(1)
  await expect(page.getByTestId('seccion-panel-resumenes')).toContainText('Información no disponible')
  await expect(page.getByTestId('seccion-panel-graficos').getByTestId('widget-panel')).toHaveCount(3)
  await expect(page.getByTestId('seccion-panel-operaciones').getByTestId('widget-panel')).toHaveCount(3)
  await expect(page.getByTestId('vista-panel')).toContainText('Información no disponible')
  await expect(page.getByTestId('vista-panel')).not.toContainText('$0')
  await expect(page.locator('[data-testid="contexto-panel"] time')).toHaveCount(0)
})

test('adapta la cuadrícula a móvil, tema oscuro y traducción inglesa', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/panel')
  const cuadricula = page.getByTestId('seccion-panel-indicadores').getByTestId('cuadricula-panel')
  await expect.poll(() => cuadricula.evaluate((elemento) => getComputedStyle(elemento).gridTemplateColumns.split(' ').length)).toBe(1)

  await page.getByRole('combobox', { name: 'Tema', exact: true }).selectOption('oscuro')
  await expect(page.locator('html')).toHaveClass(/tema-oscuro/)
  await page.getByRole('combobox', { name: 'Idioma', exact: true }).selectOption('en-US')
  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Business indicators' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Accounts receivable' })).toBeVisible()
  await expect(page.getByTestId('contexto-panel')).toContainText('Context confirmed')
})
