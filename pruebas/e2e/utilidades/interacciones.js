import { expect } from '@playwright/test'

/** Navega mediante el navegador y espera a que la vista real esté montada. */
export async function navegarVista(pagina, ruta, selectorVista = 'main') {
  await pagina.goto(ruta)
  await expect(pagina.locator(selectorVista)).toBeVisible()
}

/** Cambia de idioma mediante el selector accesible de la interfaz. */
export async function cambiarIdioma(pagina, idioma, etiquetaActual) {
  const selector = pagina.getByRole('combobox', { name: etiquetaActual, exact: true })
  await selector.selectOption(idioma)
  return selector
}

/** Cambia el tema desde el control visible de preferencias. */
export async function cambiarTema(pagina, tema, etiquetaActual) {
  await pagina.getByRole('combobox', { name: etiquetaActual, exact: true }).selectOption(tema)
}

/** Cambia la densidad desde el control visible de preferencias. */
export async function cambiarDensidad(pagina, densidad, etiquetaActual) {
  await pagina.getByRole('combobox', { name: etiquetaActual, exact: true }).selectOption(densidad)
}

/** Comprueba el título localizado del documento. */
export async function comprobarTitulo(pagina, titulo) {
  await expect(pagina).toHaveTitle(titulo)
}

/** Navega a un módulo visible utilizando su enlace de la navegación reutilizable. */
export async function navegarModulo(pagina, nombreVisible) {
  await pagina.getByTestId('navegacion-modulos').getByRole('link', {
    name: new RegExp(nombreVisible.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')),
  }).click()
}
