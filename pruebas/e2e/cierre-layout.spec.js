import { expect, test } from '@playwright/test'
import { abrirPreferencias, cerrarPreferencias, selectorDensidad, selectorTema } from './utilidades/interacciones'

const abrirBusqueda = (pagina) => pagina.getByRole('button', { name: /^(Buscar módulo|Search modules)$/ })
const paleta = (pagina) => pagina.getByRole('dialog', { name: /^(Buscar módulo|Search modules)$/ })

async function comprobarAncho(page, ancho, superficie) {
  await expect.poll(() => superficie.evaluate((elemento) => {
    const rectangulo = elemento.getBoundingClientRect()
    return rectangulo.left >= -1 && rectangulo.right <= innerWidth + 1 && document.documentElement.scrollWidth <= innerWidth
  })).toBe(true)
  expect(await page.evaluate(() => innerWidth)).toBe(ancho)
}

test('mantiene las superficies y el contenido dentro de ocho anchos en densidad amplia', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' })
  await page.goto('/')
  const preferencias = await abrirPreferencias(page)
  await selectorTema(page).selectOption('automatico')
  await selectorDensidad(page).selectOption('amplia')
  await preferencias.getByRole('combobox', { name: 'Idioma' }).selectOption('en-US')
  await cerrarPreferencias(page)
  await expect(page.locator('html')).toHaveClass(/tema-oscuro/)
  const main = page.getByRole('main')
  await expect(main.getByRole('article', { name: 'Quick links' })).toBeVisible()
  for (const ancho of [320, 375, 390, 768, 1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width: ancho, height: 760 })
    await comprobarAncho(page, ancho, page.getByRole('banner'))
    await comprobarAncho(page, ancho, main)
    await expect.poll(() => main.evaluate((elemento) => elemento.scrollWidth - elemento.clientWidth)).toBe(0)
    const panel = await abrirPreferencias(page)
    await comprobarAncho(page, ancho, panel)
    await cerrarPreferencias(page)
    await abrirBusqueda(page).click()
    await comprobarAncho(page, ancho, paleta(page))
    await expect(paleta(page).getByRole('combobox')).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(paleta(page)).toBeHidden()
  }
})

test('conserva la contracción al redimensionar y protege el foco dentro del menú móvil', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 760 })
  await page.goto('/ventas')
  const main = page.getByRole('main')
  await main.evaluate((elemento) => { elemento.dataset.prueba = 'persistente' })
  await page.getByRole('button', { name: 'Colapsar menú' }).click()
  await page.setViewportSize({ width: 390, height: 760 })
  await page.getByRole('button', { name: 'Abrir menú' }).click()
  const menu = page.getByRole('dialog', { name: 'Módulos empresariales' })
  await expect(menu).toBeVisible()
  const atajo = await abrirBusqueda(page).getAttribute('aria-keyshortcuts')
  await page.keyboard.press(atajo)
  await expect(paleta(page)).toBeHidden()
  await expect(menu).toBeVisible()
  await expect(page.locator('body')).toHaveClass(/p-overflow-hidden/)
  await page.setViewportSize({ width: 1024, height: 760 })
  await expect(menu).toBeHidden()
  await expect(page.locator('.p-drawer-mask')).toHaveCount(0)
  await expect(page.locator('body')).not.toHaveClass(/p-overflow-hidden/)
  await expect(page.locator('#navegacion-lateral')).toHaveCSS('width', '64px')
  await expect(main).toHaveAttribute('data-prueba', 'persistente')
})

test('los accesos, el historial del navegador y los módulos recientes mantienen la ruta activa', async ({ page }) => {
  await page.goto('/')
  const main = page.getByRole('main')
  const enlaces = main.getByRole('article', { name: 'Accesos rápidos' })
  await enlaces.getByRole('link', { name: /Ventas/ }).click()
  const activo = page.getByTestId('navegacion-modulos').getByRole('link', { name: /Ventas/ })
  const actual = main.getByRole('navigation').locator('[aria-current=page]')
  await expect(activo).toHaveAttribute('aria-current', 'page')
  await expect(actual).toHaveText('Ventas')
  await page.goBack()
  await expect(page).toHaveURL('/')
  const recientes = main.getByRole('article', { name: 'Módulos recientes' })
  await expect(recientes).toBeVisible()
  await page.goForward()
  await expect(page).toHaveURL('/ventas')
  await expect(actual).toHaveText('Ventas')
  await page.goBack()
  await recientes.getByRole('link', { name: /Ventas/ }).click()
  await expect(page).toHaveURL('/ventas')
  await expect(activo).toHaveAttribute('aria-current', 'page')
  await expect(page.locator('.notificaciones-base')).toHaveCount(1)
})

test('abre directamente las 16 rutas registradas y conserva sus títulos', async ({ page }) => {
  await page.goto('/')
  const enlacesMenu = page.getByTestId('navegacion-modulos').getByRole('link')
  await expect(enlacesMenu).toHaveCount(15)
  const modulos = await enlacesMenu.evaluateAll((enlaces) =>
    enlaces.map((enlace) => ({
      ruta: enlace.getAttribute('href'),
      titulo: enlace.querySelector('.elemento-menu__titulo').textContent,
    })))
  for (const { ruta, titulo } of [...modulos, { ruta: '/autenticacion/iniciar-sesion', titulo: 'Iniciar sesión' }]) {
    await page.goto(ruta)
    await expect(page.getByRole('main').getByRole('heading', { name: titulo, exact: true })).toBeVisible()
    await expect(page).toHaveTitle(titulo + ' | ERP')
  }
  await expect(page.getByTestId('navegacion-modulos')).toHaveCount(0)
})
