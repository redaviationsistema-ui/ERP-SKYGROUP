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

export const selectorTema = (pagina) => pagina.getByRole('combobox', { name: /^(Tema|Theme)$/ })
export const selectorDensidad = (pagina) => pagina.getByRole('combobox', { name: /^(Densidad visual|Display density)$/ })
export const panelPreferencias = (pagina) => pagina.getByRole('dialog', { name: /^(Preferencias|Preferences)$/ })
export const accesoPreferencias = (pagina) => pagina.getByRole('button', { name: /^(Preferencias|Preferences)$/ })

export async function abrirPreferencias(pagina) {
  const panel = panelPreferencias(pagina)
  if (!await panel.isVisible()) await accesoPreferencias(pagina).click()
  await expect(panel).toBeVisible()
  return panel
}

export async function cerrarPreferencias(pagina) {
  const panel = panelPreferencias(pagina)
  await panel.getByRole('button', { name: /^(Cerrar|Close)$/ }).click()
  await expect(panel).toBeHidden()
}

export async function cambiarTema(pagina, tema) {
  await selectorTema(pagina).selectOption(tema)
}

export async function cambiarDensidad(pagina, densidad) {
  const estabaAbierto = await panelPreferencias(pagina).isVisible()
  await abrirPreferencias(pagina)
  await selectorDensidad(pagina).selectOption(densidad)
  if (!estabaAbierto) await cerrarPreferencias(pagina)
}

export async function comprobarDensidad(pagina, densidad) {
  const estabaAbierto = await panelPreferencias(pagina).isVisible()
  await abrirPreferencias(pagina)
  await expect(selectorDensidad(pagina)).toHaveValue(densidad)
  if (!estabaAbierto) await cerrarPreferencias(pagina)
}

export async function restablecerPreferencias(pagina) {
  const panel = await abrirPreferencias(pagina)
  await panel.getByRole('button', { name: /^(Restablecer preferencias|Reset preferences)$/ }).click()
  await cerrarPreferencias(pagina)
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
