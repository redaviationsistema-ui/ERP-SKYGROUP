import { expect, test } from '@playwright/test'

const tamanos = [
  { width: 1920, height: 1080 },
  { width: 1440, height: 900 },
  { width: 1366, height: 768 },
  { width: 1024, height: 768 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
  { width: 360, height: 800 },
]

test('CRM responsivo con navegación accesible y última gráfica visible en ambos temas', async ({ page }) => {
  const errores = []
  const api = []
  page.on('pageerror', (error) => errores.push(error.message))
  page.on('console', (mensaje) => {
    if (mensaje.type() === 'error' || (mensaje.type() === 'warning' && /\[Vue warn\]|Chart\.js/i.test(mensaje.text()))) errores.push(mensaje.text())
  })
  page.on('request', (solicitud) => { if (new URL(solicitud.url()).pathname.startsWith('/api/')) api.push(solicitud.url()) })

  await page.clock.install({ time: new Date('2026-11-28T18:00:00-06:00') })
  await page.setViewportSize(tamanos[0])
  await page.goto('/autenticacion/iniciar-sesion')
  await page.getByTestId('ingresar-demostracion').click()
  await expect(page.getByTestId('vista-panel')).toBeVisible()
  const graficosPanel = page.getByTestId('vista-panel').getByTestId('grafico-base')
  await expect.poll(() => graficosPanel.count()).toBeGreaterThan(0)
  const cantidadPanel = await graficosPanel.count()
  const menu = page.locator('#navegacion-escritorio')
  const modulos = menu.getByRole('link')
  const cantidadModulos = await modulos.count()
  expect(cantidadModulos).toBeGreaterThan(6)
  await modulos.last().scrollIntoViewIfNeeded()
  await expect(modulos.last()).toBeInViewport()
  // Acotar la altura permite comprobar el desplazamiento aunque el monitor sea alto.
  await menu.evaluate((elemento) => { elemento.style.maxHeight = '15rem' })
  await modulos.last().scrollIntoViewIfNeeded()
  await expect.poll(() => menu.evaluate(({ scrollTop }) => scrollTop)).toBeGreaterThan(0)
  await expect(modulos.last()).toBeInViewport()
  await menu.evaluate((elemento) => { elemento.style.removeProperty('max-height') })
  await page.clock.setSystemTime(new Date('2026-12-01T18:00:00-06:00'))
  await menu.getByRole('link', { name: /CRM/ }).click()

  const dashboard = page.getByTestId('dashboard-crm')
  const graficos = dashboard.getByTestId('graficos-crm-generales').getByTestId('grafico-base')
  const especializados = dashboard.getByTestId('graficos-crm-especializados').getByTestId('grafico-base')
  await expect(especializados).toHaveCount(6)
  await expect(dashboard.locator('[data-tarjeta-kpi]')).toHaveCount(25)
  await expect(dashboard.getByTestId('grafico-base')).toHaveCount(12)
  await expect(dashboard.locator('[data-tarjeta-kpi]:not([data-tarjeta-kpi^="crm-solicitudes"]):not([data-tarjeta-kpi^="crm-cotizaciones"]):not([data-tarjeta-kpi="crm-actividadesRegistradas"])')).toHaveCount(14)
  await expect(dashboard.locator('[data-indicador-estado="vacio"]')).toHaveCount(1)
  await expect(graficos).toHaveCount(6)
  const navegacion = page.getByRole('navigation', { name: 'Secciones del CRM' })
  const categorias = navegacion.getByRole('button')
  await expect(categorias).toHaveText(['Gestión comercial', 'Captación', 'Oportunidades', 'Cotizaciones', 'Actividades', 'Análisis'])
  await expect(navegacion.locator('[aria-expanded="true"]')).toHaveCount(0)

  const actividades = navegacion.getByRole('button', { name: 'Actividades' })
  await actividades.focus()
  await page.keyboard.press('Enter')
  await expect(actividades).toHaveAttribute('aria-expanded', 'true')
  await expect(navegacion.getByRole('link')).toHaveCount(7)
  await expect(navegacion.getByRole('link', { name: 'Agenda comercial' })).toHaveAttribute('href', '/crm/seguimientos/agenda')
  await expect(navegacion.getByRole('link', { name: 'Mis tareas' })).toHaveAttribute('href', '/crm/tareas/mis-tareas')
  await expect(navegacion.getByRole('link', { name: 'Asignaciones comerciales' })).toHaveAttribute('href', '/crm/tareas/asignaciones')
  await navegacion.getByRole('link', { name: 'Mis tareas' }).focus()
  await page.keyboard.press('Escape')
  await expect(actividades).toBeFocused()
  await expect(actividades).toHaveAttribute('aria-expanded', 'false')
  for (const [nombre, enlaces] of [['Gestión comercial', 4], ['Captación', 3], ['Oportunidades', 2], ['Cotizaciones', 3], ['Análisis', 2]]) {
    await navegacion.getByRole('button', { name: nombre, exact: true }).click()
    await expect(navegacion.getByRole('link')).toHaveCount(enlaces)
    await expect(navegacion.locator('[aria-expanded="true"]')).toHaveCount(1)
  }

  for (const tema of ['claro', 'oscuro']) {
    await page.getByRole('combobox', { name: 'Tema', exact: true }).selectOption(tema)
    await expect(page.locator('html')).toHaveClass(new RegExp(`tema-${tema}`))
    for (const tamano of tamanos) {
      await page.setViewportSize(tamano)
      await expect(dashboard.locator('[data-tarjeta-kpi]:not([data-tarjeta-kpi^="crm-solicitudes"]):not([data-tarjeta-kpi^="crm-cotizaciones"]):not([data-tarjeta-kpi="crm-actividadesRegistradas"])')).toHaveCount(14)
      await expect(graficos.locator('canvas')).toHaveCount(6)
      await expect(especializados.locator('canvas')).toHaveCount(6)
      await expect.poll(() => page.evaluate(() => {
        const visibles = [document.documentElement, document.querySelector('.contenedor-principal'), document.querySelector('[data-testid="dashboard-crm"]')].filter(Boolean)
        return Math.max(...visibles.map((elemento) => elemento.scrollWidth - elemento.clientWidth))
      }), { message: `Desborde en ${tema} a ${tamano.width} × ${tamano.height}` }).toBeLessThanOrEqual(1)
      const ultimaGrafica = especializados.locator('canvas').last()
      await ultimaGrafica.scrollIntoViewIfNeeded()
      await expect(ultimaGrafica).toBeInViewport()
      await page.locator('#contenido-principal').evaluate((elemento) => { elemento.scrollTop = 0 })
    }
  }

  for (const grafico of await graficos.all()) await grafico.locator('summary').click()
  await expect(graficos.getByRole('table')).toHaveCount(6)
  await expect(dashboard.getByText('En curso', { exact: true }).first()).toBeVisible()
  await expect(dashboard.getByText('En proceso', { exact: true })).toBeVisible()
  await expect(dashboard).not.toContainText(/categoria-demo-1|enCurso|enProceso/)

  await page.getByRole('button', { name: 'Abrir menú', exact: true }).click()
  const movil = page.locator('#navegacion-movil')
  await movil.getByRole('link').last().scrollIntoViewIfNeeded()
  await expect(movil.getByRole('link').last()).toBeInViewport()
  await page.keyboard.press('Escape')
  await page.setViewportSize(tamanos[1])
  await actividades.click()
  await navegacion.getByRole('link', { name: 'Agenda comercial' }).click()
  await expect(page).toHaveURL(/\/crm\/seguimientos\/agenda$/)
  await expect(navegacion.locator('[aria-current="page"]')).toHaveAttribute('href', '/crm/seguimientos/agenda')
  await expect(navegacion.locator('[aria-expanded="true"]')).toHaveCount(1)

  await page.clock.setSystemTime(new Date('2026-11-28T18:00:00-06:00'))
  await menu.getByRole('link', { name: 'Panel de control Disponible', exact: true }).click()
  await expect(page.getByTestId('vista-panel')).toBeVisible()
  await expect(graficosPanel).toHaveCount(cantidadPanel)
  expect(api).toEqual([])
  expect(errores).toEqual([])
})
