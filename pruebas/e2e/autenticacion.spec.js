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

test('ofrece recuperación solo con backend configurado y conserva su ruta', async ({ page }) => {
  await page.goto('/autenticacion/iniciar-sesion')
  await expect(page.getByRole('link', { name: '¿Olvidaste tu contraseña?' })).toHaveCount(0)
  await page.goto('/autenticacion/recuperar-contrasena')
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

for (const [width, height] of [
  [1920, 1080], [1440, 900], [1366, 768], [1280, 800],
  [1024, 768], [768, 1024], [390, 844], [360, 800],
]) {
  const viewport = { width, height }
  const dispositivo = `${width}x${height}`
  test(`acceso adaptable en ${dispositivo} para ambos temas`, async ({ page }, testInfo) => {
    const errores = []
    page.on('pageerror', error => errores.push(error.message))
    page.on('console', mensaje => {
      if (mensaje.type() === 'error') errores.push(mensaje.text())
    })
    await page.setViewportSize(viewport)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/autenticacion/iniciar-sesion')
    const correo = page.getByLabel('Correo electrónico')
    const contrasena = page.locator('#inicio-sesion-contrasena')
    const tarjeta = page.getByRole('region', { name: 'Iniciar sesión' })
    const beneficios = page.getByRole('complementary')
    const boton = page.getByRole('button', { name: 'Acceder al sistema' })
    const modulos = page.getByRole('list', { name: 'Módulos empresariales' })
    await expect(tarjeta).toBeVisible()
    await expect(modulos.getByRole('listitem')).toHaveCount(4)
    await expect(modulos.getByRole('link')).toHaveCount(0)

    const posicionTarjeta = await tarjeta.boundingBox()
    const posicionBeneficios = await beneficios.boundingBox()
    if (width > 832) {
      expect(posicionTarjeta.x).toBeGreaterThan(posicionBeneficios.x)
    } else {
      expect(posicionTarjeta.y).toBeLessThan(posicionBeneficios.y)
    }

    for (const tema of ['claro', 'oscuro']) {
      await page.getByLabel('Tema').selectOption(tema)
      await expect(page.locator('html')).toHaveClass(new RegExp(`tema-${tema}`))
      const anchos = await page.evaluate(() => {
        const principal = document.querySelector('main')
        return { documento: document.documentElement.scrollWidth, contenido: principal.scrollWidth - principal.clientWidth }
      })
      expect(anchos.documento).toBeLessThanOrEqual(viewport.width)
      expect(anchos.contenido).toBeLessThanOrEqual(1)
      await expect(page.locator('#p-license-host')).toHaveCount(0)
      await expect(boton).toHaveCSS('background-color', 'rgb(255, 255, 255)')
      await expect(boton).toHaveCSS('color', 'rgb(10, 35, 66)')
      await expect(beneficios.getByRole('heading')).toHaveCSS('color', 'rgb(255, 255, 255)')
      expect(await tarjeta.evaluate(elemento => getComputedStyle(elemento, '::before').backgroundImage))
        .toContain('linear-gradient')
      const captura = testInfo.outputPath(`acceso-${dispositivo}-${tema}.png`)
      await page.screenshot({ path: captura, fullPage: true })
      await testInfo.attach(`${dispositivo}-${tema}`, { path: captura, contentType: 'image/png' })
    }

    await page.reload()
    await expect(page.locator('html')).toHaveClass(/tema-oscuro/)
    await page.getByLabel('Tema').focus()
    await page.keyboard.press('Tab')
    await expect(correo).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(contrasena).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(correo).toHaveAttribute('aria-invalid', 'true')
    await expect(contrasena).toHaveAttribute('aria-invalid', 'true')
    await page.keyboard.press('Tab')
    await expect(page.getByLabel('Mostrar contraseña')).toBeFocused()
    await page.keyboard.press('Space')
    await expect(contrasena).toHaveAttribute('type', 'text')
    if (width === 1920) {
      await page.setViewportSize({ width: 3840, height: 2160 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(3840)
      await expect(tarjeta).toBeInViewport()
    }
    expect(errores).toEqual([])
  })
}
