import { expect, test } from '@playwright/test'

test('sin bandera habilitada no permite demo por URL ni almacenamiento y conserva credenciales reales', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('modoDemostracion', 'true')
    sessionStorage.setItem('modoDemostracion', 'true')
  })
  await page.goto('/autenticacion/iniciar-sesion?modoDemostracion=true&VITE_MODO_DEMOSTRACION=true')
  await expect(page.getByTestId('ingresar-demostracion')).toHaveCount(0)
  await expect(page.getByText('Modo demostración local')).toHaveCount(0)
  await expect(page.getByLabel('Correo electrónico')).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Contraseña' })).toBeVisible()
})

test('bloquea el CRM y sus reportes especializados sin una sesión confirmada', async ({ page }) => {
  for (const ruta of ['/crm', '/crm/solicitudes-web', '/crm/cotizaciones/cotizacion-local-801', '/crm/reportes/asignaciones']) {
    await page.goto(ruta)
    await expect(page).toHaveURL(/\/autenticacion\/(sesion-no-disponible|iniciar-sesion)(?:\?|$)/)
    await expect(page.getByTestId('vista-sesion-no-disponible').or(page.getByLabel('Correo electrónico'))).toBeVisible()
    await expect(page.getByTestId('dashboard-crm')).toHaveCount(0)
    await expect(page.getByTestId('vista-reporte-crm')).toHaveCount(0)
    await expect(page.getByTestId('ingresar-demostracion')).toHaveCount(0)
  }
})

test('protege las cuatro rutas del catálogo de Inventario en el build productivo', async ({ page }) => {
  const solicitudesInventario = []
  page.on('request', (solicitud) => {
    if (new URL(solicitud.url()).pathname.startsWith('/api/inventario')) solicitudesInventario.push(solicitud.url())
  })
  for (const sufijo of ['', '/nueva', '/parte-prueba', '/parte-prueba/editar']) {
    await page.goto(`/inventario/partes${sufijo}?modoDemostracion=true`)
    await expect(page).toHaveURL(/\/autenticacion\/(sesion-no-disponible|iniciar-sesion)(?:\?|$)/)
    await expect(page.getByTestId('ingresar-demostracion')).toHaveCount(0)
  }
  expect(solicitudesInventario).toEqual([])
})
