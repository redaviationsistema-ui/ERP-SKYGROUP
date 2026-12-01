import { expect, test } from '@playwright/test'

async function abrirCatalogo(page) {
  await page.goto('/autenticacion/iniciar-sesion')
  await page.getByTestId('ingresar-demostracion').click()
  await expect(page.getByTestId('vista-panel')).toBeVisible()
  await page.getByTestId('navegacion-modulos').getByRole('link', { name: /Inventario/ }).click()
  const navegacion = page.getByRole('navigation', { name: 'Secciones de Inventario' })
  await navegacion.getByRole('button', { name: 'Catálogo', exact: true }).click()
  await navegacion.getByRole('link', { name: 'Partes de aviación', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Partes de aviación' })).toBeVisible()
}

test('conserva coincidencias, crea, edita y desactiva sin tráfico empresarial', async ({ page }) => {
  const api = []
  page.on('request', (solicitud) => { if (new URL(solicitud.url()).pathname.startsWith('/api/')) api.push(solicitud.url()) })
  await abrirCatalogo(page)
  const listado = page.getByTestId('inventario-seccion-partes')
  await expect(listado.getByText('SG-DEMO-PN-001', { exact: true })).toHaveCount(2)
  await listado.getByRole('searchbox').fill('SG-DEMO-ALT-001')
  await expect(listado.getByText('SG-DEMO-PN-001', { exact: true })).toHaveCount(1)
  await listado.getByRole('button', { name: 'Detalle de parte' }).click()
  await expect(page.getByText(/Otros registros tienen el mismo Part Number/)).toBeVisible()

  await page.getByRole('button', { name: 'Editar parte' }).click()
  await expect(page.getByRole('combobox', { name: 'Fabricante' })).toBeDisabled()
  await expect(page.getByText('demo-fabricante-historico', { exact: true })).toBeVisible()
  await page.getByRole('textbox', { name: 'Descripción' }).fill('Panel sintético editado')
  await page.getByRole('button', { name: /^Guardar( cambios)?$/ }).click()
  await expect(page.getByRole('heading', { name: 'Detalle de parte' })).toBeVisible()
  await expect(page.getByText('Panel sintético editado', { exact: true })).toBeVisible()
  await expect(page.getByText('demo-fabricante-historico', { exact: true })).toBeVisible()
  await expect(page.getByText('DEMO-FOLIO-01', { exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Desactivar parte' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Desactivar parte' }).click()
  await expect(page.getByText('Inactiva', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Desactivar parte' })).toHaveCount(0)
  await page.getByRole('button', { name: /Volver|Regresar/ }).click()
  await expect(page).toHaveURL('/inventario/partes')

  await listado.getByRole('button', { name: 'Filtros', exact: true }).click()
  const filtros = listado.getByRole('form', { name: 'Filtros' })
  await expect(filtros.getByRole('combobox', { name: 'Fabricante' })).toBeDisabled()
  await filtros.getByRole('combobox', { name: 'Estado de la parte' }).selectOption('false')
  await filtros.getByRole('button', { name: 'Filtrar' }).click()
  await expect(listado.getByRole('cell', { name: 'Inactiva', exact: true })).toHaveCount(2)
  await expect(listado.getByRole('cell', { name: 'Activa', exact: true })).toHaveCount(0)

  await listado.getByRole('button', { name: 'Nueva parte' }).click()
  await expect(page).toHaveURL('/inventario/partes/nueva')
  await page.getByRole('textbox', { name: /Part Number/ }).fill('SG-DEMO-PN-001')
  await page.getByRole('textbox', { name: 'Descripción' }).fill('Alta sintética E2E')
  await page.getByRole('button', { name: /^Guardar( cambios)?$/ }).click()
  await expect(page.getByRole('heading', { name: 'Detalle de parte' })).toBeVisible()
  await expect(page.getByText('Alta sintética E2E', { exact: true })).toBeVisible()
  await expect(page.getByText(/Otros registros tienen el mismo Part Number/)).toBeVisible()
  expect(api).toEqual([])
})

test('conserva la tabla y los controles en escritorio y móvil, en claro y oscuro', async ({ page }) => {
  await abrirCatalogo(page)
  const vista = page.getByTestId('inventario-seccion-partes')
  for (const tema of ['claro', 'oscuro']) {
    await page.getByRole('combobox', { name: 'Tema', exact: true }).selectOption(tema)
    await expect(page.locator('html')).toHaveClass(new RegExp(`tema-${tema}`))
    for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      await page.setViewportSize(viewport)
      await expect(vista.getByRole('table')).toBeVisible()
      await expect.poll(() => vista.evaluate((elemento) => Math.max(
        document.documentElement.scrollWidth - innerWidth,
        elemento.scrollWidth - elemento.clientWidth,
      ))).toBeLessThanOrEqual(1)
    }
  }
})
