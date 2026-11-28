import { expect, test } from '@playwright/test'

test('confirma y ejecuta una eliminación individual sin repetir DELETE', async ({ page }) => {
  await page.goto('/pruebas/e2e/utilidades/listado.html')
  await page.getByRole('button', { name: 'Recargar', exact: true }).click()
  const filas = page.getByRole('table', { name: 'Registros' }).locator('tbody tr')
  await filas.first().getByRole('button', { name: 'Acciones' }).click()
  await page.getByRole('menuitem', { name: 'Eliminar' }).click()
  const dialogo = page.getByRole('dialog', { name: '¿Confirmar la acción?' })
  await dialogo.getByRole('button', { name: 'Cancelar' }).click()
  await expect(dialogo).toBeHidden()
  await expect(page.getByTestId('eliminaciones')).toHaveText('')

  await filas.first().getByRole('button', { name: 'Acciones' }).click()
  await page.getByRole('menuitem', { name: 'Eliminar' }).click()
  await dialogo.getByRole('button', { name: 'Confirmar' }).click()
  await expect(page.getByTestId('eliminaciones')).toHaveText('0')
})

test('ejecuta eliminaciones masivas secuencialmente y conserva tipos de identificador', async ({ page }) => {
  await page.goto('/pruebas/e2e/utilidades/listado.html')
  await page.getByRole('button', { name: 'Recargar', exact: true }).click()
  const tabla = page.getByRole('table', { name: 'Registros' })
  await tabla.getByRole('checkbox', { name: 'Seleccionar página' }).check()
  await page.getByRole('button', { name: 'Eliminar seleccionados' }).click()
  const dialogo = page.getByRole('dialog', { name: '¿Confirmar la acción para los registros seleccionados?' })
  await dialogo.getByRole('button', { name: 'Confirmar' }).click()
  await expect(page.getByTestId('eliminaciones')).toHaveText('0,0')
  await expect(page.getByText('Confirmados')).toBeVisible()
  await expect(page.getByText('2', { exact: true }).first()).toBeVisible()
})

test('conserva el conflicto individual y no repite la eliminación', async ({ page }) => {
  await page.goto('/pruebas/e2e/utilidades/listado.html?eliminar=conflicto')
  await page.getByRole('button', { name: 'Recargar', exact: true }).click()
  const fila = page.getByRole('table', { name: 'Registros' }).locator('tbody tr').first()
  await fila.getByRole('button', { name: 'Acciones' }).click()
  await page.getByRole('menuitem', { name: 'Eliminar' }).click()
  await page.getByRole('dialog', { name: '¿Confirmar la acción?' })
    .getByRole('button', { name: 'Confirmar' }).click()
  await expect(page.getByRole('alert')).toContainText('entra en conflicto')
  await expect(page.getByTestId('eliminaciones')).toHaveText('0')
})
