import { expect, test } from '@playwright/test'

test('el área de precios muestra el servicio sin configurar sin consultar la API', async ({ page }) => {
  const solicitudesApi = []
  page.on('request', (solicitud) => {
    if (new URL(solicitud.url()).pathname.startsWith('/api/')) solicitudesApi.push(solicitud.url())
  })
  await page.goto('/autenticacion/iniciar-sesion')
  await page.getByTestId('ingresar-demostracion').click()
  await expect(page.getByTestId('vista-panel')).toBeVisible()
  await page.getByTestId('navegacion-modulos').getByRole('link', { name: /Inventario/ }).click()
  const navegacion = page.getByRole('navigation', { name: 'Secciones de Inventario' })
  for (const [grupo, nombre, recurso] of [
    ['Precios', 'Precios de referencia', 'precios'],
  ]) {
    await navegacion.getByRole('button', { name: grupo, exact: true }).click()
    await navegacion.getByRole('link', { name: nombre, exact: true }).click()
    const seccion = page.getByTestId(`inventario-seccion-${recurso}`)
    await expect(seccion).toHaveAttribute('data-estado-servicio', 'noConfigurado')
    await expect(seccion).toContainText('El servicio de inventario aún no está disponible.')
  }
  expect(solicitudesApi).toEqual([])
})
