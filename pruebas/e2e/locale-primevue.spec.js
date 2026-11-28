import { expect, test } from '@playwright/test'

const selectorIdioma = (page, idioma) => page.getByRole('combobox', {
  name: idioma === 'es-MX' ? 'Idioma' : 'Language',
  exact: true,
})

const selectorTema = (page, idioma = 'es-MX') => page.getByRole('combobox', {
  name: idioma === 'es-MX' ? 'Tema guardado' : 'Saved theme',
  exact: true,
})

const selectorDensidad = (page, idioma = 'es-MX') => page.getByRole('combobox', {
  name: idioma === 'es-MX' ? 'Densidad guardada' : 'Saved density',
  exact: true,
})

async function abrirDatePicker(page, idioma) {
  const botonCalendario = page.getByRole('button', {
    name: idioma === 'es-MX' ? 'Elegir fecha' : 'Choose date',
  })
  await botonCalendario.click()
  return page.getByRole('dialog', {
    name: idioma === 'es-MX' ? 'Elegir fecha' : 'Choose date',
  })
}

test('inicializa PrimeVue en español con etiquetas internas y calendario regional', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'es-MX')
  await expect(page).toHaveTitle('Inicio | ERP Empresarial')
  await expect(page.getByRole('heading', { name: 'Localización interna de PrimeVue' })).toBeVisible()
  await expect(page.getByRole('combobox', { name: 'Fecha de demostración' })).toHaveValue('15/09/2026')

  const calendario = await abrirDatePicker(page, 'es-MX')
  await expect(calendario.getByRole('button', { name: 'Hoy' })).toBeVisible()
  await expect(calendario.getByRole('button', { name: 'Limpiar' })).toBeVisible()
  await expect(page.locator('.p-paginator')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Página siguiente' })).toBeVisible()
})

test('cambia a inglés en PrimeVue y Vue I18n sin recargar', async ({ page }) => {
  await page.goto('/')
  await page.locator('html').evaluate((raiz) => raiz.setAttribute('data-prueba-locale-sin-recarga', 'conservado'))

  await selectorIdioma(page, 'es-MX').selectOption('en-US')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-US')
  await expect(page).toHaveTitle('Home | Enterprise ERP')
  await expect(page.getByRole('heading', { name: 'PrimeVue internal localization' })).toBeVisible()
  await expect(page.getByRole('combobox', { name: 'Sample date' })).toHaveValue('09/15/2026')

  const calendario = await abrirDatePicker(page, 'en-US')
  await expect(calendario.getByRole('button', { name: 'Today' })).toBeVisible()
  await expect(calendario.getByRole('button', { name: 'Clear' })).toBeVisible()
  await expect(page.locator('.p-paginator')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Next page' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-prueba-locale-sin-recarga', 'conservado')
})

test('regresa a español y mantiene funcionales DatePicker y Paginator', async ({ page }) => {
  await page.goto('/')
  await selectorIdioma(page, 'es-MX').selectOption('en-US')
  await selectorIdioma(page, 'en-US').selectOption('es-MX')

  await expect(page.getByRole('combobox', { name: 'Fecha de demostración' })).toHaveValue('15/09/2026')
  await expect(page.getByRole('button', { name: 'Página siguiente' })).toBeVisible()
  await page.getByRole('button', { name: 'Página siguiente' }).click()
  await expect(page.getByRole('button', { name: 'Página 2' })).toHaveAttribute('aria-current', 'page')

  const calendario = await abrirDatePicker(page, 'es-MX')
  await expect(calendario.getByRole('button', { name: 'Hoy' })).toBeVisible()
})

test('recupera inglés persistido y configura PrimeVue desde el inicio tras recargar', async ({ page }) => {
  await page.goto('/')
  await selectorIdioma(page, 'es-MX').selectOption('en-US')
  await page.reload()

  await expect(page.locator('html')).toHaveAttribute('lang', 'en-US')
  await expect(page).toHaveTitle('Home | Enterprise ERP')
  await expect(selectorIdioma(page, 'en-US')).toHaveValue('en-US')
  await expect(page.getByRole('combobox', { name: 'Sample date' })).toHaveValue('09/15/2026')
  await expect(page.getByRole('button', { name: 'Next page' })).toBeVisible()
  const calendario = await abrirDatePicker(page, 'en-US')
  await expect(calendario.getByRole('button', { name: 'Today' })).toBeVisible()
})

test('conserva tema y densidad al cambiar locale PrimeVue y mantener funcionales los componentes', async ({ page }) => {
  const errores = []
  page.on('pageerror', (error) => errores.push(error.message))
  await page.goto('/')
  await selectorTema(page).selectOption('oscuro')
  await selectorDensidad(page).selectOption('amplia')
  await selectorIdioma(page, 'es-MX').selectOption('en-US')

  await expect(page.locator('html')).toHaveClass(/tema-oscuro/)
  await expect(page.locator('html')).toHaveClass(/densidad-amplia/)
  await expect(page.locator('.panel-inicio')).toHaveCSS('background-color', 'rgb(30, 41, 59)')
  await expect(page.locator('.diagnostico-densidad__campo')).toHaveCSS('min-height', '48px')
  await expect(page.getByRole('button', { name: 'Next page' })).toBeVisible()
  await expect(page.getByTestId('diagnostico-iconografia').locator('svg').first()).toBeVisible()
  await page.getByRole('button', { name: 'Next page' }).click()
  await expect(page.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page')
  expect(errores).toEqual([])
})
