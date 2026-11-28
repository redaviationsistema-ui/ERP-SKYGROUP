import { expect, test } from '@playwright/test'

const tema = (page) => page.getByRole('combobox', { name: 'Tema guardado', exact: true })
const densidad = (page) => page.getByRole('combobox', { name: 'Densidad guardada', exact: true })
const idioma = (page) => page.getByRole('combobox', { name: 'Idioma', exact: true })

async function leerDimensiones(page) {
  return page.evaluate(() => {
    const raiz = getComputedStyle(document.documentElement)
    return {
      campo: document.querySelector('.diagnostico-densidad__campo').getBoundingClientRect().height,
      boton: document.querySelector('.diagnostico-densidad__boton').getBoundingClientRect().height,
      fila: document.querySelector('.diagnostico-densidad__tabla tbody tr').getBoundingClientRect().height,
      separacion: raiz.getPropertyValue('--erp-separacion-elementos').trim(),
    }
  })
}

test('cambia tema mediante el selector y aplica/restaura colores', async ({ page }) => {
  await page.goto('/')
  await tema(page).selectOption('oscuro')
  await expect(page.locator('html')).toHaveClass(/tema-oscuro/)
  await expect(page.locator('html')).not.toHaveClass(/tema-claro/)
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.querySelector('.panel-inicio')).backgroundColor))
    .toBe('rgb(30, 41, 59)')
  await expect(page.locator('.panel-inicio')).toHaveCSS('color', 'rgb(241, 245, 249)')

  await tema(page).selectOption('claro')
  await expect(page.locator('html')).toHaveClass(/tema-claro/)
  await expect(page.locator('html')).not.toHaveClass(/tema-oscuro/)
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.querySelector('.panel-inicio')).backgroundColor))
    .toBe('rgb(255, 255, 255)')
})

test('actualiza dimensiones reales mediante los controles de densidad', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('diagnostico-densidades')).toBeVisible()
  const compacta = await leerDimensiones(page)
  await densidad(page).selectOption('normal')
  const normal = await leerDimensiones(page)
  await densidad(page).selectOption('amplia')
  const amplia = await leerDimensiones(page)
  await densidad(page).selectOption('compacta')
  const restaurada = await leerDimensiones(page)

  expect(normal.campo).toBeGreaterThan(compacta.campo)
  expect(normal.boton).toBeGreaterThan(compacta.boton)
  expect(normal.fila).toBeGreaterThan(compacta.fila)
  expect(amplia.campo).toBeGreaterThan(normal.campo)
  expect(amplia.boton).toBeGreaterThan(normal.boton)
  expect(amplia.fila).toBeGreaterThan(normal.fila)
  expect(restaurada).toEqual(compacta)
})

test('actualiza automáticamente el tema efectivo sin cambiar la preferencia', async ({ page }) => {
  await page.goto('/')
  await tema(page).selectOption('automatico')
  await expect(tema(page)).toHaveValue('automatico')

  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(page.locator('html')).toHaveClass(/tema-oscuro/)
  await expect(tema(page)).toHaveValue('automatico')
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(page.locator('html')).toHaveClass(/tema-claro/)
  await expect(page.locator('html')).not.toHaveClass(/tema-oscuro/)
  await expect(tema(page)).toHaveValue('automatico')
})

test('mantiene temas explícitos aunque cambie el esquema del sistema', async ({ page }) => {
  await page.goto('/')
  await tema(page).selectOption('claro')
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(page.locator('html')).toHaveClass(/tema-claro/)
  await expect(page.locator('html')).not.toHaveClass(/tema-oscuro/)

  await tema(page).selectOption('oscuro')
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(page.locator('html')).toHaveClass(/tema-oscuro/)
  await expect(page.locator('html')).not.toHaveClass(/tema-claro/)
})

test('recupera tema oscuro y densidad amplia tras recargar', async ({ page }) => {
  await page.goto('/')
  await tema(page).selectOption('oscuro')
  await densidad(page).selectOption('amplia')
  await page.reload()

  await expect(tema(page)).toHaveValue('oscuro')
  await expect(densidad(page)).toHaveValue('amplia')
  await expect(page.locator('html')).toHaveClass(/tema-oscuro/)
  await expect(page.locator('html')).toHaveClass(/densidad-amplia/)
  await expect.poll(() => leerDimensiones(page)).toMatchObject({ campo: 48, boton: 48, fila: 56 })
  await expect(page.locator('.panel-inicio')).toHaveCSS('background-color', 'rgb(30, 41, 59)')
})

test('recupera automatico y continúa reaccionando al sistema tras recargar', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')
  await tema(page).selectOption('automatico')
  await expect(page.locator('html')).toHaveClass(/tema-oscuro/)
  await page.reload()

  await expect(tema(page)).toHaveValue('automatico')
  await expect(page.locator('html')).toHaveClass(/tema-oscuro/)
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(page.locator('html')).toHaveClass(/tema-claro/)
  await expect(tema(page)).toHaveValue('automatico')
})

test('restablece las tres preferencias predeterminadas y las conserva al recargar', async ({ page }) => {
  await page.goto('/')
  await tema(page).selectOption('oscuro')
  await densidad(page).selectOption('amplia')
  await idioma(page).selectOption('en-US')
  await page.getByRole('button', { name: 'Reset preferences' }).click()

  await expect(page.locator('h1')).toHaveText('ERP Empresarial')
  await expect(page.locator('html')).toHaveAttribute('lang', 'es-MX')
  await expect(page).toHaveTitle('Inicio | ERP Empresarial')
  await expect(tema(page)).toHaveValue('claro')
  await expect(densidad(page)).toHaveValue('compacta')
  await expect(page.locator('html')).toHaveClass(/tema-claro/)
  await expect(page.locator('html')).toHaveClass(/densidad-compacta/)
  await expect(page.locator('.formatos-regionales dd').first()).toContainText('1,250,000')

  await page.reload()
  await expect(idioma(page)).toHaveValue('es-MX')
  await expect(tema(page)).toHaveValue('claro')
  await expect(densidad(page)).toHaveValue('compacta')
  await expect(page.locator('html')).toHaveClass(/tema-claro/)
  await expect(page.locator('html')).toHaveClass(/densidad-compacta/)
})

test('conserva preferencias visuales, idioma, formatos y navegación integrados', async ({ page }) => {
  await page.goto('/')
  await tema(page).selectOption('oscuro')
  await densidad(page).selectOption('amplia')
  await idioma(page).selectOption('en-US')

  await expect(page).toHaveTitle('Home | Enterprise ERP')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-US')
  await expect(page.locator('.formatos-regionales dd').nth(3)).toContainText('USD 1,250,000.50')
  await page.getByRole('button', { name: 'Test component' }).click()
  await expect(page.getByRole('status')).toHaveText('Interactions: 1')
  await expect(page.getByTestId('diagnostico-iconografia').locator('svg').first()).toBeVisible()

  await page.goto('/ruta-inexistente-sincronizacion')
  await expect(page.locator('h1')).toHaveText('Page not found')
  await expect(page.locator('html')).toHaveClass(/tema-oscuro/)
  await expect(page.locator('html')).toHaveClass(/densidad-amplia/)
  await page.getByRole('link', { name: 'Back to home' }).click()
  await expect(page.locator('h1')).toHaveText('Enterprise ERP')
  await expect(page).toHaveTitle('Home | Enterprise ERP')
  await expect(page.locator('html')).toHaveClass(/tema-oscuro/)
  await expect(page.locator('html')).toHaveClass(/densidad-amplia/)
})
