import { expect, test } from '@playwright/test'

test('las rutas públicas de autenticación siguen disponibles sin sesión', async ({ page }) => {
  await page.goto('/autenticacion/iniciar-sesion')
  await expect(page).toHaveURL(/\/autenticacion\/iniciar-sesion$/)
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible()
})

test('bloquea rutas empresariales cuando Laravel no está configurado', async ({ page }) => {
  await page.goto('/inventario')
  await expect(page).toHaveURL(/\/autenticacion\/sesion-no-disponible\?destino=inventario$/)
  await expect(page.getByTestId('vista-sesion-no-disponible')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'No fue posible verificar la sesión.' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Reintentar verificación' })).toBeEnabled()
})

test('el reintento es explícito y mantiene bloqueado el contenido empresarial', async ({ page }) => {
  await page.goto('/panel')
  await page.getByRole('button', { name: 'Reintentar verificación' }).click()
  await expect(page.getByTestId('vista-sesion-no-disponible')).toBeVisible()
  await expect(page).toHaveURL(/\/autenticacion\/sesion-no-disponible\?destino=panel$/)
  await expect(page.getByTestId('vista-inicio-sesion')).toHaveCount(0)
})

test('la ruta de acceso denegado tampoco se abre sin una sesión confirmada', async ({ page }) => {
  await page.goto('/acceso-denegado')
  await expect(page).toHaveURL(/\/autenticacion\/sesion-no-disponible\?destino=acceso-denegado$/)
  await expect(page.getByTestId('vista-acceso-denegado')).toHaveCount(0)
  await expect(page.getByTestId('vista-sesion-no-disponible')).toBeVisible()
})
