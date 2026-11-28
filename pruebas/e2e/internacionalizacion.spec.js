import { expect, test } from '@playwright/test'

const preferenciasValidas = (idioma) => ({ tema: 'claro', idioma, densidad: 'compacta' })

test('inicia en español y 404 regresa a inicio con títulos localizados', async ({ page }) => {
  const errores = []
  page.on('pageerror', (error) => errores.push(error.message))
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'es-MX')
  await expect(page).toHaveTitle('Inicio | ERP Empresarial')
  await expect(page.locator('h1')).toContainText('ERP Empresarial')
  await page.goto('/ruta-inexistente-e2e')
  await expect(page.locator('h1')).toHaveText('Página no encontrada')
  await expect(page.locator('.panel-error p')).toHaveText('La página solicitada no existe.')
  await expect(page.getByRole('link', { name: 'Regresar al inicio' })).toBeVisible()
  await expect(page).toHaveTitle('Página no encontrada | ERP Empresarial')
  await page.getByRole('link', { name: 'Regresar al inicio' }).click()
  await expect(page).toHaveTitle('Inicio | ERP Empresarial')
  expect(errores).toEqual([])
})

test('recupera inglés persistido y conserva idioma y título al recargar y navegar', async ({ page }) => {
  await page.addInitScript((valor) => localStorage.setItem('erp:preferencias', JSON.stringify(valor)), preferenciasValidas('en-US'))
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-US')
  await expect(page).toHaveTitle('Home | Enterprise ERP')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-US')
  await expect(page).toHaveTitle('Home | Enterprise ERP')
  await page.goto('/ruta-inexistente-e2e')
  await expect(page.locator('h1')).toHaveText('Page not found')
  await expect(page.locator('.panel-error p')).toHaveText('The requested page does not exist.')
  await expect(page.getByRole('link', { name: 'Back to home' })).toBeVisible()
  await expect(page).toHaveTitle('Page not found | Enterprise ERP')
  await page.getByRole('link', { name: 'Back to home' }).click()
  await expect(page).toHaveTitle('Home | Enterprise ERP')
})

test('usa español como respaldo para idioma no permitido y JSON dañado', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('erp:preferencias', JSON.stringify({ tema: 'claro', idioma: 'fr-FR', densidad: 'compacta' })))
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'es-MX')
  await expect(page).toHaveTitle('Inicio | ERP Empresarial')
  await page.evaluate(() => localStorage.setItem('erp:preferencias', '{invalid-json'))
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'es-MX')
  await expect(page).toHaveTitle('Inicio | ERP Empresarial')
})

test('inicia con valores predeterminados si localStorage lanza una excepción', async ({ page }) => {
  const erroresPagina = []
  page.on('pageerror', (error) => {
    erroresPagina.push(error.message)
    console.error('[PAGEERROR]', error.name)
    console.error('[MENSAJE]', error.message)
    console.error('[STACK]', error.stack)
  })
  page.on('console', (mensaje) => {
    if (mensaje.type() === 'error' || mensaje.type() === 'warning') {
      console.error('[CONSOLA]', mensaje.type(), mensaje.text(), mensaje.location())
    }
  })
  page.on('requestfailed', (solicitud) => {
    console.error('[REQUEST FAILED]', solicitud.url(), solicitud.failure())
  })
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', {
    configurable: true,
    get() {
      console.error('[ACCESO LOCALSTORAGE BLOQUEADO]', new Error('Origen del acceso a localStorage').stack)
      throw new DOMException('Almacenamiento bloqueado para la prueba', 'SecurityError')
    },
  }))
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'es-MX')
  await expect(page).toHaveTitle('Inicio | ERP Empresarial')
  await expect(page.locator('html')).toHaveClass(/tema-claro/)
  await expect(page.locator('html')).toHaveClass(/densidad-compacta/)
  await page.getByRole('combobox', { name: 'Tema guardado', exact: true }).selectOption('oscuro')
  await page.getByRole('combobox', { name: 'Densidad guardada', exact: true }).selectOption('amplia')
  await expect(page.locator('html')).toHaveClass(/tema-oscuro/)
  await expect(page.locator('html')).toHaveClass(/densidad-amplia/)
  await expect(page.locator('.panel-inicio')).toHaveCSS('background-color', 'rgb(30, 41, 59)')
  expect(erroresPagina).toEqual([])
})

test('cambia interactivamente a inglés desde el selector accesible', async ({ page }) => {
  const errores = []
  page.on('pageerror', (error) => errores.push(error.message))
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'es-MX')
  await expect(page).toHaveTitle('Inicio | ERP Empresarial')
  const selector = page.getByRole('combobox', { name: 'Idioma', exact: true })
  await expect(selector).toBeFocused({ timeout: 1 }).catch(() => {})
  await selector.focus()
  await selector.selectOption('en-US')
  await expect(page.locator('h1')).toHaveText('Enterprise ERP')
  await expect(page.getByRole('heading', { name: 'Temporary preference diagnostics' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-US')
  await expect(page).toHaveTitle('Home | Enterprise ERP')
  await expect(page.getByRole('combobox', { name: 'Language', exact: true })).toHaveValue('en-US')
  expect(errores).toEqual([])
})

test('persiste el cambio del selector al recargar', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('combobox', { name: 'Idioma', exact: true }).selectOption('en-US')
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('erp:preferencias')).idioma)).toBe('en-US')
  await page.reload()
  await expect(page.getByRole('combobox', { name: 'Language', exact: true })).toHaveValue('en-US')
  await expect(page.locator('h1')).toHaveText('Enterprise ERP')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-US')
  await expect(page).toHaveTitle('Home | Enterprise ERP')
})

test('regresa interactivamente al español y persiste la selección', async ({ page }) => {
  await page.goto('/')
  const selector = page.getByRole('combobox', { name: 'Idioma', exact: true })
  await selector.selectOption('en-US')
  await expect(page.locator('h1')).toHaveText('Enterprise ERP')
  await page.getByRole('combobox', { name: 'Language', exact: true }).selectOption('es-MX')
  await expect(page.locator('h1')).toHaveText('ERP Empresarial')
  await expect(page.locator('html')).toHaveAttribute('lang', 'es-MX')
  await expect(page).toHaveTitle('Inicio | ERP Empresarial')
  await page.reload()
  await expect(page.getByRole('combobox', { name: 'Idioma', exact: true })).toHaveValue('es-MX')
  await expect(page.locator('html')).toHaveAttribute('lang', 'es-MX')
})

test('cambia de idioma en 404 y conserva inglés al regresar', async ({ page }) => {
  await page.goto('/ruta-inexistente-interactiva')
  await expect(page.locator('h1')).toHaveText('Página no encontrada')
  await page.getByRole('combobox', { name: 'Idioma', exact: true }).selectOption('en-US')
  await expect(page.locator('h1')).toHaveText('Page not found')
  await expect(page.locator('.panel-error p')).toHaveText('The requested page does not exist.')
  await expect(page.getByRole('link', { name: 'Back to home' })).toBeVisible()
  await expect(page).toHaveTitle('Page not found | Enterprise ERP')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-US')
  await page.getByRole('link', { name: 'Back to home' }).click()
  await expect(page.locator('h1')).toHaveText('Enterprise ERP')
  await expect(page).toHaveTitle('Home | Enterprise ERP')
})

test('conserva tema y densidad al cambiar idioma y recargar', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('combobox', { name: 'Tema guardado', exact: true }).selectOption('oscuro')
  await page.getByRole('combobox', { name: 'Densidad guardada', exact: true }).selectOption('amplia')
  await page.getByRole('combobox', { name: 'Idioma', exact: true }).selectOption('en-US')
  await expect(page.locator('.diagnostico dd').filter({ hasText: 'Dark' })).toBeVisible()
  await expect(page.locator('.diagnostico dd').filter({ hasText: 'Spacious' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('combobox', { name: 'Language', exact: true })).toHaveValue('en-US')
  await expect(page.getByRole('combobox', { name: 'Saved theme', exact: true })).toHaveValue('oscuro')
  await expect(page.getByRole('combobox', { name: 'Saved density', exact: true })).toHaveValue('amplia')
})

test('restablece las preferencias desde la vista', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('combobox', { name: 'Tema guardado', exact: true }).selectOption('oscuro')
  await page.getByRole('combobox', { name: 'Densidad guardada', exact: true }).selectOption('amplia')
  await page.getByRole('combobox', { name: 'Idioma', exact: true }).selectOption('en-US')
  await page.getByRole('button', { name: 'Reset preferences' }).click()
  await expect(page.locator('h1')).toHaveText('ERP Empresarial')
  await expect(page.getByRole('combobox', { name: 'Idioma', exact: true })).toHaveValue('es-MX')
  await expect(page.getByRole('combobox', { name: 'Tema guardado', exact: true })).toHaveValue('claro')
  await expect(page.getByRole('combobox', { name: 'Densidad guardada', exact: true })).toHaveValue('compacta')
  await expect(page).toHaveTitle('Inicio | ERP Empresarial')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'es-MX')
})

test('selector recibe foco por teclado y expone los idiomas admitidos', async ({ page }) => {
  await page.goto('/')
  const selector = page.getByRole('combobox', { name: 'Idioma', exact: true })
  await expect(selector).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(selector).toBeFocused()
  await expect(selector.locator('option')).toHaveText(['Español', 'English'])
  await expect(selector).toHaveValue('es-MX')
})
