import { expect, test } from '@playwright/test'

test('la selección empresarial requiere sesión y no presenta empresas ficticias sin Laravel', async ({ page }) => {
  await page.goto('/autenticacion/seleccionar-empresa')

  await expect(page.locator('[data-testid="vista-sesion-no-disponible"]')).toBeVisible()
  await expect(page).toHaveURL(/\/autenticacion\/sesion-no-disponible\?destino=autenticacion-seleccionar-empresa$/)
  await expect(page.getByText('No fue posible cargar o confirmar el contexto')).toHaveCount(0)
  await expect(page.getByText('No hay empresas disponibles')).toHaveCount(0)
})
