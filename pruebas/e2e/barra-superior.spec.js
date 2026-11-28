import { expect, test } from '@playwright/test'
import {
  accesoPreferencias,
  abrirPreferencias,
  cerrarPreferencias,
  panelPreferencias,
  selectorDensidad,
  selectorTema,
} from './utilidades/interacciones'

test('centraliza preferencias, aplica cambios por teclado y restaura el foco', async ({ page }) => {
  const solicitudes = []
  page.on('request', (solicitud) => {
    if (['fetch', 'xhr'].includes(solicitud.resourceType())) solicitudes.push(solicitud.url())
  })
  await page.goto('/ventas')
  const barra = page.getByRole('banner')
  const acceso = accesoPreferencias(page)
  const panel = panelPreferencias(page)
  await expect(barra).toHaveCount(1)
  await expect(barra).toHaveCSS('min-height', '56px')
  await expect(barra.getByText('Sistema de gestión empresarial')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Colapsar menú' })).toHaveCount(1)
  await expect(selectorTema(page)).toHaveCount(1)
  await acceso.focus()
  await page.keyboard.press('Enter')
  await expect(panel.getByRole('heading', { name: 'Preferencias' })).toBeFocused()
  await expect(acceso).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByRole('combobox', { name: 'Idioma', exact: true })).toHaveCount(1)
  await expect(selectorTema(page)).toHaveCount(1)

  await page.keyboard.press('Tab')
  const idioma = panel.getByRole('combobox', { name: 'Idioma', exact: true })
  await expect(idioma).toBeFocused()
  await idioma.selectOption('en-US')
  await expect(panel.getByRole('heading', { name: 'Preferences' })).toBeVisible()
  await selectorTema(page).selectOption('automatico')
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(page.locator('html')).toHaveClass(/tema-oscuro/)
  await selectorDensidad(page).selectOption('normal')
  await expect(barra).toHaveCSS('min-height', '64px')
  await selectorDensidad(page).selectOption('amplia')
  await expect(barra).toHaveCSS('min-height', '72px')

  await panel.getByRole('heading', { name: 'Preferences' }).focus()
  await page.keyboard.press('Escape')
  await expect(panel).toBeHidden()
  await expect(acceso).toBeFocused()
  await expect(selectorTema(page)).toHaveValue('automatico')
  await expect(page.getByRole('main').getByRole('heading', { name: 'Sales' })).toBeVisible()
  expect(solicitudes).toEqual([])
})

test.describe('barra con puntero táctil', () => {
  test.use({ hasTouch: true })

  test('ajusta los controles y el panel desde 320 px hasta escritorio', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 })
    await page.goto('/ventas')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const barra = page.getByRole('banner')
    for (const ancho of [320, 375, 768, 1280]) {
      await page.setViewportSize({ width: ancho, height: 700 })
      const panel = await abrirPreferencias(page)
      const medidas = await panel.evaluate((elemento) => {
        const rectangulo = elemento.getBoundingClientRect()
        return { inicio: rectangulo.left, fin: rectangulo.right, anchoDocumento: document.documentElement.scrollWidth }
      })
      expect(medidas.inicio).toBeGreaterThanOrEqual(0)
      expect(medidas.fin).toBeLessThanOrEqual(ancho)
      expect(medidas.anchoDocumento).toBe(ancho)
      await expect(accesoPreferencias(page)).toHaveCSS('min-height', '44px')
      await cerrarPreferencias(page)
      await expect(accesoPreferencias(page)).toBeFocused()
      await expect.poll(() => barra.evaluate((elemento) => elemento.scrollWidth)).toBe(ancho)
    }
  })
})
