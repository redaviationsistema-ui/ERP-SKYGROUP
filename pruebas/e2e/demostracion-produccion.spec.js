import { expect, test } from '@playwright/test'

test('sin bandera habilitada no permite demo por URL ni almacenamiento y conserva credenciales reales', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('modoDemostracion', 'true')
    sessionStorage.setItem('modoDemostracion', 'true')
  })
  await page.goto('/autenticacion/iniciar-sesion?modoDemostracion=true&VITE_MODO_DEMOSTRACION=true')
  await expect(page.getByTestId('ingresar-demostracion')).toHaveCount(0)
  await expect(page.getByText('Modo demostración local')).toHaveCount(0)
  await expect(page.getByLabel('Correo electrónico')).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Contraseña' })).toBeVisible()
})
