import { expect, test } from '@playwright/test'
import { abrirCategoriaCrm } from './utilidades/abrirCategoriaCrm'

test('gestiona solicitudes comerciales y web en el mismo recurso sin llamadas API', async ({ page }) => {
  const solicitudesApi = []
  const erroresConsola = []
  page.on('request', (solicitud) => { if (new URL(solicitud.url()).pathname.startsWith('/api/')) solicitudesApi.push(solicitud.url()) })
  page.on('pageerror', (error) => erroresConsola.push(error.message))
  page.on('console', (mensaje) => { if (mensaje.type() === 'error') erroresConsola.push(mensaje.text()) })

  await page.goto('/autenticacion/iniciar-sesion')
  await page.getByTestId('ingresar-demostracion').click()
  await expect(page).toHaveURL(/\/panel$/)
  await page.getByTestId('navegacion-modulos').getByRole('link', { name: /CRM/ }).click()
  await abrirCategoriaCrm(page, 'Captación')
  await page.getByRole('link', { name: 'Solicitudes comerciales', exact: true }).click()
  await expect(page).toHaveURL(/\/crm\/solicitudes-comerciales$/)
  await expect(page.getByRole('row', { name: /WEB-0001.*Solicitud de renta ejecutiva/ })).toBeVisible()
  await expect(page.getByRole('row', { name: /WA-0002/ })).toBeVisible()

  await page.getByRole('link', { name: 'Solicitudes web', exact: true }).click()
  await expect(page).toHaveURL(/\/crm\/solicitudes-web$/)
  const filasWeb = page.getByRole('row')
  await expect(filasWeb.filter({ hasText: 'WEB-0001' })).toHaveCount(1)
  await expect(filasWeb.filter({ hasText: 'WA-0002' })).toHaveCount(0)

  await page.getByRole('button', { name: 'Nueva solicitud', exact: true }).click()
  await expect(page).toHaveURL(/\/crm\/solicitudes-comerciales\/nueva$/)
  await page.getByRole('textbox', { name: 'Asunto', exact: true }).fill('Solicitud web E2E')
  await page.getByRole('combobox', { name: 'Línea de negocio' }).click()
  await page.getByRole('option', { name: 'Renta de aviones' }).click()
  await page.getByRole('combobox', { name: 'Canal' }).click()
  await page.getByRole('option', { name: 'Web', exact: true }).click()
  await page.getByRole('textbox', { name: 'Nombre del interesado', exact: true }).fill('Persona E2E')
  await page.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(page).toHaveURL(/\/crm\/solicitudes-comerciales\/demo-solicitud-comercial-\d+$/)
  await expect(page.getByText('Solicitud web E2E', { exact: true })).toBeVisible()
  const detalle = page.url()

  await page.getByRole('button', { name: 'Editar', exact: true }).click()
  await expect(page).toHaveURL(/\/crm\/solicitudes-comerciales\/demo-solicitud-comercial-\d+\/editar$/)
  await page.getByRole('textbox', { name: 'Asunto', exact: true }).fill('Solicitud web E2E editada')
  await page.getByRole('button', { name: 'Guardar cambios', exact: true }).click()
  await expect(page).toHaveURL(detalle)
  await expect(page.getByText('Solicitud web E2E editada', { exact: true })).toBeVisible()

  expect(solicitudesApi).toEqual([])
  expect(erroresConsola).toEqual([])
})
