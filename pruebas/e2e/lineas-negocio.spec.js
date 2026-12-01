import { expect, test } from '@playwright/test'
import { abrirCategoriaCrm } from './utilidades/abrirCategoriaCrm'

test('gestiona líneas de negocio en demostración sin API y conserva registros al desactivar', async ({ page }) => {
  const solicitudesApi = []
  const erroresConsola = []
  page.on('request', (solicitud) => {
    if (new URL(solicitud.url()).pathname.startsWith('/api/')) solicitudesApi.push(solicitud.url())
  })
  page.on('pageerror', (error) => erroresConsola.push(error.message))
  page.on('console', (mensaje) => { if (mensaje.type() === 'error') erroresConsola.push(mensaje.text()) })

  await page.goto('/autenticacion/iniciar-sesion')
  await page.getByTestId('ingresar-demostracion').click()
  await expect(page).toHaveURL(/\/panel$/)
  await page.getByTestId('navegacion-modulos').getByRole('link', { name: /CRM/ }).click()
  await expect(page).toHaveURL(/\/crm$/)
  await abrirCategoriaCrm(page, 'Gestión comercial')
  await page.getByRole('link', { name: 'Líneas de negocio', exact: true }).click()
  await expect(page).toHaveURL(/\/crm\/lineas-negocio$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Líneas de negocio' })).toBeVisible()
  await expect(page.getByRole('row', { name: /renta-aviones Renta de aviones/ })).toBeVisible()

  await page.getByRole('button', { name: 'Filtros', exact: true }).click()
  const formularioFiltros = page.getByRole('form', { name: 'Filtros' })
  await formularioFiltros.getByRole('textbox', { name: 'Grupo', exact: true }).fill('Servicios de lujo')
  await formularioFiltros.getByRole('button', { name: 'Filtrar', exact: true }).click()
  await expect(page.getByRole('row', { name: /villas-lujo Villas de lujo/ })).toBeVisible()
  await expect(page.getByRole('row', { name: /renta-aviones/ })).toHaveCount(0)
  await formularioFiltros.getByRole('button', { name: 'Restablecer', exact: true }).click()

  const busqueda = page.getByRole('searchbox', { name: 'Buscar por código, nombre o grupo' })
  await busqueda.fill('concierge')
  await expect(page.getByRole('row', { name: /concierge Concierge/ })).toBeVisible()
  await expect(page.getByRole('row', { name: /renta-aviones/ })).toHaveCount(0)
  await busqueda.fill('')

  await page.getByRole('button', { name: 'Nueva línea de negocio' }).click()
  await expect(page).toHaveURL(/\/crm\/lineas-negocio\/nueva$/)
  await page.getByRole('textbox', { name: 'Código', exact: true }).fill('E2E-13-1')
  await page.getByRole('textbox', { name: 'Nombre', exact: true }).fill('Servicio E2E')
  await page.getByRole('textbox', { name: 'Grupo', exact: true }).fill('Servicios de prueba')
  await page.getByRole('spinbutton', { name: 'Orden', exact: true }).fill('900')
  await page.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(page).toHaveURL(/\/crm\/lineas-negocio\/demo-linea-negocio-/)
  await expect(page.getByText('Servicio E2E', { exact: true })).toBeVisible()
  const urlDetalle = page.url()

  await page.getByRole('button', { name: 'Editar', exact: true }).click()
  await expect(page).toHaveURL(/\/crm\/lineas-negocio\/demo-linea-negocio-\d+\/editar$/)
  await page.getByRole('textbox', { name: 'Nombre', exact: true }).fill('Servicio E2E editado')
  await page.getByRole('button', { name: 'Guardar cambios', exact: true }).click()
  await expect(page).toHaveURL(urlDetalle)
  await expect(page.getByText('Servicio E2E editado', { exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Desactivar', exact: true }).click()
  const dialogo = page.getByRole('dialog')
  await expect(dialogo).toContainText('Las referencias históricas se conservarán')
  await dialogo.getByRole('button', { name: 'Desactivar', exact: true }).click()
  await expect(page.getByTestId('linea-negocio-activo')).toHaveText('Inactiva')
  await expect(page.getByText('Servicio E2E editado', { exact: true })).toBeVisible()

  expect(solicitudesApi).toEqual([])
  expect(erroresConsola).toEqual([])
})
