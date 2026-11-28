import { expect, test } from '@playwright/test'

async function abrir(page, ruta = '/0') {
  await page.goto('/pruebas/e2e/utilidades/creacion.html#/detalle-prueba' + ruta)
  await expect(page.getByRole('heading', { level: 1, name: 'Consultar' })).toBeVisible()
}

test('consulta directa un identificador cero y representa valores', async ({ page }) => {
  await abrir(page)
  await expect(page.getByText('Registro 0').first()).toBeVisible()
  await expect(page.getByText(/29 feb 2024|29\/02\/2024/)).toBeVisible()
  await expect(page.getByText(/9,007,199,254,740,993\.23/)).toBeVisible()
  await expect(page.getByText('No', { exact: true })).toBeVisible()
  await expect(page.getByText('***', { exact: true })).toBeVisible()
  await expect(page.getByTestId('consultas').first()).toHaveText('0')
})

test('rechaza identificadores inválidos sin solicitar GET', async ({ page }) => {
  await page.goto('/pruebas/e2e/utilidades/creacion.html#/detalle-prueba/%21')
  await expect(page.getByRole('alert')).toContainText('La solicitud no tiene un formato válido.')
  await expect(page.getByTestId('consultas')).toHaveText('')
})

for (const [caso, mensaje] of [
  ['ausente', 'No se encontró'],
  ['prohibido', 'autorización'],
  ['contrato', 'Ocurrió un error inesperado'],
  ['red', 'No fue posible conectar'],
  ['tiempo', 'tardó demasiado'],
]) {
  test(`muestra el error ${caso} y permite recargar`, async ({ page }) => {
    await abrir(page, '/0?consulta=' + caso)
    await expect(page.getByRole('alert')).toContainText(mensaje)
    await page.getByRole('button', { name: 'Reintentar' }).click()
    await expect(page.getByTestId('consultas')).toHaveText('0,0')
    await expect(page.getByText('Registro 0').first()).toBeVisible()
  })
}

test('cancela y cambia de identificador descartando respuestas obsoletas', async ({ page }) => {
  await abrir(page, '/lento?cargaLenta=si&cancelarConsulta=si')
  await page.getByRole('button', { name: 'Cancelar consulta' }).click()
  await page.getByRole('link', { name: 'Ver ABC-01' }).click()
  await expect(page.getByText('Registro ABC-01').first()).toBeVisible()
  await expect(page.getByTestId('obsoletas')).toHaveText('1')
})

test('navega a listado y edición mediante rutas reales', async ({ page }) => {
  await abrir(page, '/ABC-01')
  await expect(page.getByText('Registro ABC-01').first()).toBeVisible()
  await page.getByRole('button', { name: 'Editar', exact: true }).click()
  await expect(page).toHaveURL(/#\/editar\/ABC-01$/)
  await page.goBack()
  await page.getByRole('button', { name: 'Regresar', exact: true }).click()
  await expect(page).toHaveURL(/#\/listado$/)
})

test('usa una sola región principal y adapta tema, idioma y móvil', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await abrir(page, '/ABC-01')
  await expect(page.getByRole('main')).toHaveCount(1)
  await page.getByRole('button', { name: 'Oscuro' }).click()
  await expect(page.locator('html')).toHaveClass(/tema-oscuro/)
  await page.getByRole('combobox', { name: 'Idioma' }).selectOption('en-US')
  await expect(page.getByRole('heading', { level: 1, name: 'View' })).toBeVisible()
  expect(await page.locator('html').evaluate((elemento) => elemento.scrollWidth)).toBeLessThanOrEqual(375)
})
