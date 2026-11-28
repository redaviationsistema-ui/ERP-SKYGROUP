import { expect, test } from '@playwright/test'

test('integra listado, creación, detalle, edición y regreso mediante rutas independientes', async ({ page }) => {
  await page.goto('/pruebas/e2e/utilidades/creacion.html#/registros')
  await expect(page.getByRole('heading', { level: 1, name: 'Registros' })).toBeVisible()

  await page.getByRole('button', { name: 'Crear registro' }).click()
  await expect(page).toHaveURL(/#\/registros\/nuevo/)
  await page.getByRole('textbox', { name: 'Nombre', exact: true }).fill('Registro integrado')
  await page.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(page).toHaveURL(/#\/registros\/0$/)
  await expect(page.getByText('Registro integrado').first()).toBeVisible()

  await page.getByRole('button', { name: 'Editar', exact: true }).click()
  await expect(page).toHaveURL(/#\/registros\/0\/editar/)
  const nombre = page.getByRole('textbox', { name: 'Nombre', exact: true })
  await nombre.fill('Registro editado')
  await page.getByRole('button', { name: 'Guardar cambios', exact: true }).click()
  await expect(page.getByTestId('escrituras')).toContainText('Registro editado')

  await page.getByRole('button', { name: 'Cancelar', exact: true }).first().click()
  await expect(page).toHaveURL(/#\/registros$/)
})
