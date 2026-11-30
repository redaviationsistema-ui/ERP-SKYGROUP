import { expect, test } from '@playwright/test'

test('abre el formulario por la ruta canónica y conserva el alias anterior', async ({ page }) => {
  await page.goto('/autenticacion')
  await expect(page).toHaveURL(/\/autenticacion\/iniciar-sesion$/)
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible()
  await expect(page.getByLabel('Correo electrónico')).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Contraseña' })).toBeVisible()
  await expect(page.getByLabel('Mostrar contraseña')).toBeVisible()
})

test('sin rutas Laravel no simula acceso ni permite navegar al panel', async ({ page }) => {
  await page.goto('/autenticacion/iniciar-sesion')
  await page.getByLabel('Correo electrónico').fill('persona@example.test')
  await page.getByRole('textbox', { name: 'Contraseña' }).fill('credencial-de-prueba')
  await page.getByRole('textbox', { name: 'Contraseña' }).press('Enter')

  await expect(page.getByRole('alert').getByText('El servicio de autenticación no está disponible.')).toBeVisible()
  await expect(page).toHaveURL(/\/autenticacion\/iniciar-sesion$/)
  await expect(page.locator('[data-testid="vista-inicio-sesion"]')).toBeVisible()
})

test('permite abrir recuperación y mantiene neutral el resultado sin Laravel', async ({ page }) => {
  await page.goto('/autenticacion/iniciar-sesion')
  await page.getByRole('link', { name: '¿Olvidaste tu contraseña?' }).click()
  await expect(page).toHaveURL(/\/autenticacion\/recuperar-contrasena$/)
  await expect(page.getByRole('heading', { name: 'Recuperar contraseña' })).toBeVisible()
  await page.getByLabel('Correo electrónico').fill('persona@example.test')
  await page.getByLabel('Correo electrónico').press('Enter')
  await expect(page.getByRole('alert').getByText('El servicio de autenticación no está disponible.')).toBeVisible()
  await expect(page.getByText('Si existe una cuenta asociada')).toHaveCount(0)
})

test('retira token y correo del URL al abrir restablecimiento y bloquea el enlace sin token', async ({ page }) => {
  await page.goto('/autenticacion/restablecer-contrasena?token=valor-sensible&email=persona%40example.test')
  await expect(page).toHaveURL(/\/autenticacion\/restablecer-contrasena$/)
  await expect(page.getByRole('heading', { name: 'Restablecer contraseña' })).toBeVisible()
  await expect(page.getByLabel('Correo electrónico')).toHaveValue('persona@example.test')
  await expect(page.getByText('valor-sensible')).toHaveCount(0)

  await page.goto('/autenticacion/restablecer-contrasena')
  await expect(page.getByText('El enlace está incompleto')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Solicitar nuevas instrucciones' })).toBeVisible()
  await expect(page.locator('form')).toHaveCount(0)
})

test('actualiza idioma y tema, y conserva el formulario usable en móvil', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/autenticacion/iniciar-sesion')
  await page.getByLabel('Idioma').selectOption('en-US')
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
  await page.getByLabel('Theme').selectOption('oscuro')
  await expect(page.locator('html')).toHaveClass(/tema-oscuro/)
  await expect(page.getByLabel('Email address')).toBeVisible()

  await page.goto('/autenticacion/recuperar-contrasena')
  await expect(page.getByRole('heading', { name: 'Recover password' })).toBeVisible()
  await expect(page.locator('html')).toHaveClass(/tema-oscuro/)
  const desbordamiento = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
  expect(desbordamiento).toBe(false)
})
