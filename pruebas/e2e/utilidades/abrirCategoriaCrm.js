export async function abrirCategoriaCrm(page, nombre) {
  const boton = page.getByRole('navigation', { name: 'Secciones del CRM' }).getByRole('button', { name: nombre, exact: true })
  await boton.waitFor()
  if (await boton.getAttribute('aria-expanded') !== 'true') await boton.click()
}
