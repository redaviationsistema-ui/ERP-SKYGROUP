import { expect, test } from '@playwright/test'

const selector = (page, name) => page.getByRole('combobox', { name, exact: true })
const bloque = (page, etiqueta) => page.locator('.formatos-regionales dl div').filter({ has: page.locator('dt', { hasText: etiqueta }) })

test('muestra formatos regionales deterministas y valores ausentes', async ({ page }) => {
  await page.goto('/')
  const seccion = page.getByRole('region', { name: 'Diagnóstico de formatos regionales' })
  await expect(seccion).toBeVisible()
  await expect(bloque(page, 'Número').locator('dd')).toHaveText('1,250,000')
  await expect(bloque(page, 'Decimal').locator('dd')).toHaveText('1,250.75')
  await expect(bloque(page, 'Moneda').locator('dd')).toContainText('USD')
  await expect(bloque(page, 'Porcentaje').locator('dd')).toHaveText('15%')
  await expect(bloque(page, 'Fecha larga').locator('dd')).toContainText('27')
  await expect(bloque(page, 'Valor no disponible').locator('dd')).toHaveText('—')
})

test('actualiza etiquetas y formatos al cambiar idioma sin recargar', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('combobox', { name: 'Idioma', exact: true }).selectOption('en-US')
  await expect(page.getByRole('region', { name: 'Regional format diagnostics' })).toBeVisible()
  await expect(bloque(page, 'Long date').locator('dd')).toContainText('November')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-US')
  await expect(page).toHaveTitle('Home | Enterprise ERP')
  await page.getByRole('combobox', { name: 'Language', exact: true }).selectOption('es-MX')
  await expect(page.getByRole('region', { name: 'Diagnóstico de formatos regionales' })).toBeVisible()
  await expect(bloque(page, 'Fecha larga').locator('dd')).toContainText('noviembre')
})

test('cambia moneda manteniendo importe y precisión monetaria propia', async ({ page }) => {
  await page.goto('/')
  const control = selector(page, 'Moneda de ejemplo')
  for (const [codigo, decimales, importeEsperado] of [['USD', '2', '1,250,000.50'], ['MXN', '2', '1,250,000.50'], ['EUR', '2', '1,250,000.50'], ['JPY', '0', '1,250,001']]) {
    await control.selectOption(codigo)
    const text = await bloque(page, 'Moneda').locator('dd').innerText()
    expect(text).toContain(codigo)
    const partes = new Intl.NumberFormat('es-MX', { style: 'currency', currency: codigo, currencyDisplay: 'code' }).formatToParts(1250000.5)
    expect((partes.find((parte) => parte.type === 'fraction')?.value.length ?? 0).toString()).toBe(decimales)
    expect(text).toContain(importeEsperado)
  }
})

test('recalcula instante al cambiar zona horaria', async ({ page }) => {
  await page.goto('/')
  const control = selector(page, 'Zona horaria')
  const fechaBase = await bloque(page, 'Fecha y hora').locator('dd').innerText()
  await control.selectOption('America/Mexico_City')
  const cdmx = await bloque(page, 'Fecha y hora').locator('dd').innerText()
  expect(cdmx).not.toBe(fechaBase)
  await control.selectOption('Asia/Tokyo')
  const tokio = await bloque(page, 'Fecha y hora').locator('dd').innerText()
  expect(tokio).not.toBe(cdmx)
})

test('fecha calendario y hora independiente no cambian con la zona elegida', async ({ page }) => {
  await page.goto('/')
  const fecha = await bloque(page, 'Fecha calendario').locator('dd').innerText()
  const horaCivil = await bloque(page, 'Hora independiente').locator('dd').innerText()
  const control = selector(page, 'Zona horaria')
  for (const zona of ['America/Mexico_City', 'America/New_York', 'Europe/London', 'Asia/Tokyo']) {
    await control.selectOption(zona)
    await expect(bloque(page, 'Fecha calendario').locator('dd')).toHaveText(fecha)
    await expect(bloque(page, 'Hora independiente').locator('dd')).toHaveText(horaCivil)
  }
})

test('conserva idioma persistido y formatos en inglés tras recargar', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('combobox', { name: 'Idioma', exact: true }).selectOption('en-US')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-US')
  await expect(page.getByRole('region', { name: 'Regional format diagnostics' })).toBeVisible()
  await expect(bloque(page, 'Long date').locator('dd')).toContainText('November')
  await expect(page).toHaveTitle('Home | Enterprise ERP')
})
