import { expect, test } from '@playwright/test'
import {
  cambiarDensidad,
  cambiarIdioma,
  cambiarTema,
  comprobarTitulo,
  navegarModulo,
  navegarVista,
} from './utilidades/interacciones'

test('navega entre inicio y módulos conservando el enlace activo', async ({ page }) => {
  await navegarVista(page, '/')
  await expect(page.getByTestId('navegacion-modulos').getByRole('link')).toHaveCount(15)
  await navegarModulo(page, 'Ventas')

  await expect(page).toHaveURL(/\/ventas$/)
  await expect(page.getByRole('heading', { name: 'Ventas' })).toBeVisible()
  await expect(page.getByTestId('navegacion-modulos').getByRole('link', { name: /Ventas/ })).toHaveAttribute('aria-current', 'page')
  await page.getByRole('link', { name: 'Regresar al inicio' }).click()
  await expect(page).toHaveURL('/')
})

test('permite acceso directo a una ruta registrada y actualiza el título', async ({ page }) => {
  await navegarVista(page, '/ventas')
  await expect(page.getByRole('heading', { name: 'Ventas' })).toBeVisible()
  await comprobarTitulo(page, 'Ventas | ERP Empresarial')
  await expect(page.locator('html')).toHaveClass(/tema-claro/)
  await expect(page.locator('.estado-base')).toContainText('Pendiente')
  await expect(page.locator('.panel-modulo-pendiente')).toContainText('Las funcionalidades de este módulo se implementarán en una misión posterior.')
  await expect(page.locator('.panel-modulo-pendiente')).toHaveCSS('background-color', 'rgb(255, 255, 255)')
})

test('cambia el idioma, conserva la navegación y actualiza el título del módulo', async ({ page }) => {
  await navegarVista(page, '/')
  await cambiarIdioma(page, 'en-US', 'Idioma')
  await navegarModulo(page, 'Sales')

  await expect(page.getByRole('heading', { name: 'Sales' })).toBeVisible()
  await comprobarTitulo(page, 'Sales | Enterprise ERP')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-US')
  await page.getByRole('link', { name: 'Back to home' }).click()
  await expect(page.getByRole('heading', { name: 'Business modules' })).toBeVisible()
  await comprobarTitulo(page, 'Home | Enterprise ERP')
})

test('conserva tema y densidad al navegar a un módulo', async ({ page }) => {
  await navegarVista(page, '/')
  await cambiarTema(page, 'oscuro', 'Tema guardado')
  await cambiarDensidad(page, 'compacta', 'Densidad guardada')
  await navegarModulo(page, 'Ventas')

  await expect(page.locator('html')).toHaveClass(/tema-oscuro/)
  await expect(page.locator('html')).toHaveClass(/densidad-compacta/)
  await expect(page.locator('.estado-base')).toContainText('Pendiente')
  await expect(page.locator('.panel-modulo-pendiente')).toHaveCSS('background-color', 'rgb(30, 41, 59)')
})

test('la ruta inexistente mantiene la página 404 y el regreso al inicio', async ({ page }) => {
  await navegarVista(page, '/ruta-inexistente')
  await expect(page.getByRole('heading', { name: 'Página no encontrada' })).toBeVisible()
  await comprobarTitulo(page, 'Página no encontrada | ERP Empresarial')
  await page.getByRole('link', { name: 'Regresar al inicio' }).click()
  await expect(page).toHaveURL('/')
  await expect(page.getByRole('heading', { name: 'ERP Empresarial' })).toBeVisible()
})
