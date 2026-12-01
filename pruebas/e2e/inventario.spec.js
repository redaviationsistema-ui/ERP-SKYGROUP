import { expect, test } from '@playwright/test'
import { SECCIONES_INVENTARIO } from '../../src/modulos/inventario/configuraciones/inventario.configuracion'

async function abrirInventario(page) {
  await page.goto('/autenticacion/iniciar-sesion')
  await page.getByTestId('ingresar-demostracion').click()
  await expect(page.getByTestId('vista-panel')).toBeVisible()
  await page.getByTestId('navegacion-modulos').getByRole('link', { name: /Inventario/ }).click()
  await expect(page.getByRole('heading', { name: 'Inventario', exact: true })).toBeVisible()
}

test('muestra el contexto, abre las 25 secciones autorizadas y conserva el CRM', async ({ page }) => {
  const solicitudes = []
  const errores = []
  page.on('request', (solicitud) => {
    if (new URL(solicitud.url()).pathname.startsWith('/api/')) solicitudes.push(solicitud.url())
  })
  page.on('pageerror', (error) => errores.push(error.message))
  await abrirInventario(page)

  const contexto = page.getByTestId('contexto-inventario')
  await expect(contexto).toContainText('Sky Group')
  await expect(contexto).toContainText('Oficina central')
  const indicadores = page.getByTestId('indicadores-inventario').locator('[data-tarjeta-kpi]')
  await expect(indicadores).toHaveCount(7)
  await expect(indicadores.locator('.widget-panel__sin-valor')).toHaveCount(7)

  const navegacion = page.getByRole('navigation', { name: 'Secciones de Inventario' })
  const categorias = ['Catálogo', 'Información técnica', 'Certificaciones', 'Precios', 'Almacenes', 'Movimientos', 'Análisis']
  await expect(navegacion.getByRole('button')).toHaveText(categorias)
  const catalogo = navegacion.getByRole('button', { name: 'Catálogo' })
  await catalogo.focus()
  await page.keyboard.press('Enter')
  await expect(catalogo).toHaveAttribute('aria-expanded', 'true')
  await navegacion.getByRole('link').first().focus()
  await page.keyboard.press('Escape')
  await expect(catalogo).toBeFocused()
  await expect(catalogo).toHaveAttribute('aria-expanded', 'false')

  for (const { id, grupo } of SECCIONES_INVENTARIO) {
    const categoria = navegacion.locator(`button[data-grupo="${grupo}"]`)
    if (await categoria.getAttribute('aria-expanded') === 'false') await categoria.click()
    await expect(navegacion.locator('[aria-expanded="true"]')).toHaveCount(1)
    const enlace = navegacion.locator(`a[href="/inventario/${id}"]`)
    await enlace.click()
    await expect(enlace).toHaveAttribute('aria-current', 'page')
    await expect(page.getByTestId(`inventario-seccion-${id}`)).toContainText(id === 'partes' ? 'Catálogo local de demostración' : 'Funcionalidad pendiente')
  }

  await page.getByRole('link', { name: 'Regresar a Inventario' }).click()
  await expect(page).toHaveURL('/inventario')
  await page.getByTestId('navegacion-modulos').getByRole('link', { name: /^CRM/ }).click()
  await expect(page.getByRole('navigation', { name: 'Secciones del CRM' })).toBeVisible()
  expect(errores).toEqual([])
  expect(solicitudes).toEqual([])
})

test('mantiene categorías, estado pendiente y botones corporativos en claro y oscuro en cuatro anchos', async ({ page }) => {
  await abrirInventario(page)
  const tema = page.getByRole('combobox', { name: 'Tema', exact: true })
  const vista = page.getByTestId('vista-inventario')
  const acceso = vista.getByRole('link', { name: 'Partes de aviación', exact: true })
  for (const modo of ['claro', 'oscuro']) {
    await tema.selectOption(modo)
    await expect(page.locator('html')).toHaveClass(new RegExp(`tema-${modo}`))
    await expect(acceso).toHaveCSS('background-color', 'rgb(255, 255, 255)')
    await expect(acceso).toHaveCSS('color', 'rgb(10, 35, 66)')
    for (const [width, height] of [[1920, 1080], [1440, 900], [768, 1024], [390, 844]]) {
      await page.setViewportSize({ width, height })
      await expect.poll(() => vista.evaluate((elemento) => Math.max(
        elemento.scrollWidth - elemento.clientWidth,
        document.documentElement.scrollWidth - window.innerWidth,
        elemento.closest('main').scrollWidth - elemento.closest('main').clientWidth,
      ))).toBeLessThanOrEqual(1)
      await expect(vista.getByRole('navigation')).toBeVisible()
    }
  }
  await acceso.click()
  await expect(page.getByRole('heading', { name: 'Partes de aviación' })).toBeVisible()
  await page.getByRole('combobox', { name: 'Idioma', exact: true }).selectOption('en-US')
  await expect(page.getByRole('heading', { name: 'Aviation parts' })).toBeVisible()
  await expect(vista).toContainText('Feature pending')
})
