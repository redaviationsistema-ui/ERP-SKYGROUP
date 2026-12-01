import { expect, test } from '@playwright/test'

test('anima las rutas y cancela el movimiento cuando cambia la preferencia del sistema', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/panel', { waitUntil: 'commit' })
  await expect(page.getByTestId('vista-panel')).toBeVisible()
  await page.evaluate(() => {
    const animar = Element.prototype.animate
    window.movimientosRuta = []
    Element.prototype.animate = function (fotogramas, opciones) {
      const resultado = animar.call(this, fotogramas, opciones)
      if (opciones?.id === 'erp-transicion-pagina') {
        resultado.pause()
        window.movimientosRuta.push(resultado)
      }
      return resultado
    }
  })
  await page.getByTestId('navegacion-modulos').getByRole('link', { name: /^Ventas/ }).click()
  await expect(page).toHaveURL(/\/ventas$/)
  await expect.poll(() => page.evaluate(() => window.movimientosRuta.length)).toBe(1)
  expect(await page.evaluate(() => window.movimientosRuta[0].playState)).toBe('paused')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(() => page.evaluate(() => window.movimientosRuta[0].playState)).toBe('idle')
  await page.getByTestId('navegacion-modulos').getByRole('link', { name: /^Panel de control/ }).click()
  await expect(page.getByTestId('vista-panel')).toBeVisible()
  await expect.poll(() => page.evaluate(() => window.movimientosRuta.length)).toBe(1)
  await expect(page.locator('.encabezado-panel h1')).toHaveCSS('animation-name', 'none')
  await expect(page.locator('.layout-empresarial')).toHaveCSS('transition-duration', '0s')
})

test('conserva acordeón, foco y controles cuando se reduce el movimiento', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/panel')
  const comercial = page.getByRole('button', { name: 'Comercial', exact: true })
  await comercial.focus()
  await page.keyboard.press('Enter')
  await expect(comercial).toBeFocused()
  await expect(comercial).toHaveAttribute('aria-expanded', 'false')
  await expect(page.getByTestId('navegacion-modulos').getByRole('link', { name: /^Ventas/ })).toHaveCount(0)
  await page.keyboard.press('Enter')
  await expect(comercial).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByTestId('navegacion-modulos').getByRole('link', { name: /^Ventas/ })).toBeVisible()
  await page.getByTestId('abrir-personalizacion-panel').click()
  const dialogo = page.getByRole('dialog', { name: 'Personalizar panel' })
  await expect(dialogo).toBeVisible()
  await expect.poll(() => dialogo.evaluate((elemento) => elemento.contains(document.activeElement))).toBe(true)
  await page.keyboard.press('Escape')
  await expect(dialogo).toBeHidden()
})
