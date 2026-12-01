import { expect, test } from '@playwright/test'
import { abrirCategoriaCrm } from './utilidades/abrirCategoriaCrm'

test('consulta y vincula cotizaciones del CRM sin tráfico empresarial', async ({ page }) => {
  const api = []
  const errores = []
  page.on('request', (solicitud) => { if (new URL(solicitud.url()).pathname.startsWith('/api/')) api.push(solicitud.url()) })
  page.on('pageerror', (error) => errores.push(error.message))
  await page.goto('/autenticacion/iniciar-sesion')
  await page.getByTestId('ingresar-demostracion').click()
  await expect(page).toHaveURL(/\/panel$/)
  await page.getByTestId('navegacion-modulos').getByRole('link', { name: /CRM/ }).click()
  await abrirCategoriaCrm(page, 'Cotizaciones')
  await page.getByRole('link', { name: 'Cotizaciones vinculadas', exact: true }).click()
  await expect(page).toHaveURL(/\/crm\/cotizaciones$/)
  const folio = page.getByRole('link', { name: 'COT-LOCAL-801', exact: true })
  const segunda = page.getByRole('link', { name: 'COT-LOCAL-802', exact: true })
  await expect(segunda).toBeVisible()
  await page.getByRole('searchbox', { name: 'Buscar por folio, cliente o número de parte' }).fill('PN-LOCAL-803')
  await expect(segunda).toHaveCount(0)
  await folio.click()
  await expect(page.getByText('validated', { exact: true })).toBeVisible()
  await expect(page.getByText('seguimiento', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Partidas de cotización' }).click()
  await expect(page.getByText('12345678901234567890.2500', { exact: true })).toBeVisible()
  await expect(page.getByText('N/A', { exact: true })).toHaveCount(2)
  await page.getByRole('button', { name: 'Regresar', exact: true }).click()
  await page.getByRole('link', { name: 'Vincular cotización' }).click()
  const cliente = page.getByRole('textbox', { name: 'ID de cliente CRM', exact: true })
  const guardar = page.getByRole('button', { name: 'Guardar vínculos' })
  await cliente.fill('cliente-inexistente')
  await guardar.click()
  await expect(page.getByRole('alert')).toContainText(/disponible/i)
  await cliente.fill('demo-cliente-1')
  for (const [nombre, id] of [
    ['ID de prospecto', 'demo-prospecto-1'],
    ['ID de oportunidad', 'demo-oportunidad-1'],
    ['ID de solicitud comercial', 'demo-solicitud-comercial-1'],
  ]) await page.getByRole('textbox', { name: nombre, exact: true }).fill(id)
  await guardar.click()
  await expect(page).toHaveURL(/\/crm\/cotizaciones\/cotizacion-local-801$/)
  for (const id of ['demo-cliente-1', 'demo-prospecto-1', 'demo-oportunidad-1', 'demo-solicitud-comercial-1']) {
    await page.getByRole('link', { name: id, exact: true }).click()
    const relacionadas = page.getByRole('region', { name: 'Cotizaciones relacionadas' })
    await expect(relacionadas.getByRole('link', { name: 'COT-LOCAL-801' })).toHaveCount(1)
    await relacionadas.getByRole('link', { name: 'COT-LOCAL-801' }).click()
  }
  expect(api).toEqual([])
  expect(errores).toEqual([])
})
