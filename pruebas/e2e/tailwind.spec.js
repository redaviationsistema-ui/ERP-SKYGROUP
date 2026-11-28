import { expect, test } from '@playwright/test'

const obtenerEstilosRejilla = (pagina) => pagina.getByTestId('rejilla-diagnostico-tailwind').evaluate((rejilla) => {
  const estilo = getComputedStyle(rejilla)

  return {
    display: estilo.display,
    gap: estilo.gap,
    columnas: estilo.gridTemplateColumns.trim().split(/\s+/).length,
    paddingElementos: [...rejilla.children].map((elemento) => getComputedStyle(elemento).padding),
    desbordamiento: rejilla.scrollWidth > rejilla.clientWidth,
  }
})

test('aplica utilidades Tailwind mediante estilos calculados', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')

  const seccion = page.getByTestId('diagnostico-tailwind')
  const rejilla = page.getByTestId('rejilla-diagnostico-tailwind')

  await expect(seccion).toBeVisible()
  await expect.poll(() => seccion.evaluate((elemento) => {
    const estilo = getComputedStyle(elemento)
    return { display: estilo.display, direction: estilo.flexDirection, gap: estilo.gap }
  })).toEqual({ display: 'flex', direction: 'column', gap: '16px' })

  await expect.poll(() => obtenerEstilosRejilla(page)).toEqual({
    display: 'grid',
    gap: '16px',
    columnas: 3,
    paddingElementos: ['16px', '16px', '16px'],
    desbordamiento: false,
  })
})

test('cambia de una a tres columnas en los anchos previstos sin desbordamiento', async ({ page }) => {
  await page.goto('/')
  const seccion = page.getByTestId('diagnostico-tailwind')
  const rejilla = page.getByTestId('rejilla-diagnostico-tailwind')

  for (const [ancho, cantidadColumnas] of [[375, 1], [768, 3], [1440, 3]]) {
    await page.setViewportSize({ width: ancho, height: 900 })
    await expect.poll(async () => {
      const estilos = await obtenerEstilosRejilla(page)
      return { columnas: estilos.columnas, desbordamiento: estilos.desbordamiento }
    }).toEqual({ columnas: cantidadColumnas, desbordamiento: false })
    await expect(seccion).toBeVisible()
    await expect.poll(() => rejilla.evaluate((elemento) => getComputedStyle(elemento).gap)).toBe('16px')
  }

  await page.setViewportSize({ width: 375, height: 900 })
  await expect.poll(() => obtenerEstilosRejilla(page)).toMatchObject({ paddingElementos: ['16px', '16px', '16px'] })
})

test('conserva PrimeVue, los controles accesibles y el cambio de idioma', async ({ page }) => {
  await page.goto('/')

  const boton = page.getByRole('button', { name: 'Probar componente' })
  await expect(boton).toBeVisible()
  await expect(boton).toHaveClass(/p-button/)
  await expect.poll(() => page.evaluate(() => ({
    token: getComputedStyle(document.documentElement).getPropertyValue('--p-primary-color').trim(),
    fondo: getComputedStyle(document.querySelector('.diagnostico-primevue .p-button')).backgroundColor,
  }))).toMatchObject({ token: expect.stringMatching(/.+/), fondo: expect.stringMatching(/^rgb\(/) })
  await expect(page.getByRole('combobox', { name: 'Idioma', exact: true })).toBeVisible()

  await boton.click()
  await expect(page.getByRole('status')).toHaveText('Interacciones: 1')
  await page.getByRole('combobox', { name: 'Idioma', exact: true }).selectOption('en-US')

  const botonIngles = page.getByRole('button', { name: 'Test component' })
  await expect(botonIngles).toBeVisible()
  await expect(page.getByRole('combobox', { name: 'Language', exact: true })).toHaveValue('en-US')
  await botonIngles.click()
  await expect(page.getByRole('status')).toHaveText('Interactions: 2')
})
