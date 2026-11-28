import { expect, test } from '@playwright/test'

const nombre = (page) => page.getByRole('textbox', { name: 'Nombre', exact: true })
const guardar = (page) => page.getByRole('button', { name: 'Guardar cambios', exact: true })
const consultas = (page) => page.getByTestId('consultas')
const escrituras = (page) => page.getByTestId('escrituras')

async function abrir(page, ruta = '/0') {
  await page.goto('/pruebas/e2e/utilidades/creacion.html#/editar' + ruta)
  await expect(page.getByRole('heading', { level: 1, name: 'Editar' })).toBeVisible()
}

test('carga por GET desde la ruta con cero y conserva formatos, valores falsos y permisos de presentación', async ({ page }) => {
  await abrir(page, '/0?cargaLenta=si')
  await expect(page.getByRole('status').filter({ hasText: /^Cargando$/ })).toBeVisible()
  await expect(guardar(page)).toBeDisabled()
  await expect(nombre(page)).toHaveValue('Registro 0')
  await expect(page.getByText('Referencia del registro: 0')).toBeVisible()
  await expect(consultas(page)).toHaveText('0')
  await expect(page.getByRole('spinbutton', { name: 'Cantidad' })).toHaveValue('0')
  await expect(page.getByRole('checkbox', { name: 'Activo' })).not.toBeChecked()
  await expect(page.getByLabel('Importe')).toHaveValue('9007199254740993.23')
  await expect(page.getByLabel('Fecha', { exact: true })).toHaveValue('29/02/2024')
  await expect(page.getByLabel('Fecha', { exact: true })).toBeDisabled()
  await expect(guardar(page)).toBeDisabled()

  await nombre(page).fill('Borrador')
  await expect(page.getByTestId('cambios')).toHaveText('contacto.nombre')
  await nombre(page).fill('Registro 0')
  await expect(guardar(page)).toBeDisabled()
  await expect(page.getByTestId('cambios')).toHaveText('')
  await page.getByRole('link', { name: 'Editar sin fecha' }).click()
  await expect(nombre(page)).toHaveValue('Registro vacio')
  await expect(page.getByLabel('Fecha', { exact: true })).toHaveValue('')
})

for (const ruta of ['', '/%21']) {
  test(`rechaza el identificador ausente o inválido (${ruta || 'ausente'}) sin HTTP`, async ({ page }) => {
    await abrir(page, ruta)
    await expect(page.getByRole('alert')).toContainText('La solicitud no tiene un formato válido.')
    await expect(nombre(page)).toHaveCount(0)
    await expect(guardar(page)).toHaveCount(0)
    await expect(consultas(page)).toHaveText('')
  })
}

for (const [caso, mensaje] of [
  ['ausente', 'No se encontró'],
  ['prohibido', 'autorización'],
  ['contrato', 'Ocurrió un error inesperado'],
  ['sinRegistro', 'Ocurrió un error inesperado'],
  ['red', 'No fue posible conectar'],
  ['tiempo', 'tardó demasiado'],
]) {
  test(`presenta el fallo de consulta ${caso} y permite reintentar`, async ({ page }) => {
    await abrir(page, '/0?consulta=' + caso)
    await expect(page.getByRole('alert')).toContainText(mensaje)
    await expect(nombre(page)).toHaveCount(0)
    await expect(guardar(page)).toHaveCount(0)
    await page.getByRole('button', { name: 'Reintentar' }).click()
    await expect(nombre(page)).toHaveValue('Registro 0')
    await expect(consultas(page)).toHaveText('0,0')
    await expect(escrituras(page)).toHaveText('[]')
  })
}

test('permite reintentar una consulta cancelada y descarta una respuesta obsoleta al cambiar de ID', async ({ page }) => {
  await abrir(page, '/lento?cancelarConsulta=si')
  await page.getByRole('button', { name: 'Cancelar consulta' }).click()
  await expect(page.getByRole('alert')).toContainText('La consulta del registro se canceló.')
  await page.getByRole('button', { name: 'Reintentar' }).click()
  await expect(consultas(page)).toHaveText('lento,lento')
  await page.getByRole('link', { name: 'Editar ABC-01' }).click()
  await expect(nombre(page)).toHaveValue('Registro ABC-01')
  await expect(page.getByTestId('obsoletas')).toHaveText('2')
  await expect(nombre(page)).toHaveValue('Registro ABC-01')
  await expect(consultas(page)).toHaveText('lento,lento,ABC-01')
})

test('aplica Zod antes de PUT y actualiza la línea base solo tras la escritura confirmada', async ({ page }) => {
  await abrir(page)
  await nombre(page).fill('')
  await guardar(page).click()
  await expect(page.getByRole('alert')).toContainText('Introduce un nombre.')
  await expect(escrituras(page)).toHaveText('[]')
  await nombre(page).fill('Nombre actualizado')
  await nombre(page).evaluate((entrada) => {
    entrada.form.requestSubmit()
    entrada.form.requestSubmit()
  })
  await expect(page.getByTestId('resultado')).toHaveText('200')
  await expect(escrituras(page)).toHaveText('[{"metodo":"PUT","id":"0","datos":{"nombre":"Nombre actualizado","cantidad":0,"activo":false,"importe":"9007199254740993.23"}}]')
  await expect(page.getByTestId('cambios')).toHaveText('')
  await expect(guardar(page)).toBeDisabled()
  await nombre(page).fill('Segunda edición')
  await expect(guardar(page)).toBeEnabled()
  await guardar(page).click()
  await expect(page.getByText('Los cambios se guardaron correctamente.')).toBeVisible()
  const enviadas = JSON.parse(await escrituras(page).textContent())
  expect(enviadas.map(({ datos }) => datos.nombre)).toEqual(['Nombre actualizado', 'Segunda edición'])
})

test('PATCH envía solo los cambios permitidos y reconoce un 204', async ({ page }) => {
  await abrir(page, '/ABC-01?metodo=patch&escritura=sinContenido')
  await nombre(page).fill('Solo el nombre')
  await guardar(page).click()
  await expect(page.getByTestId('resultado')).toHaveText('204')
  await expect(escrituras(page)).toHaveText('[{"metodo":"PATCH","id":"ABC-01","datos":{"nombre":"Solo el nombre"}}]')
  await expect(nombre(page)).toHaveValue('Solo el nombre')
  await expect(guardar(page)).toBeDisabled()
})

test('409 conserva el borrador hasta que se autoriza explícitamente consultar de nuevo', async ({ page }) => {
  await abrir(page, '/0?escritura=conflicto')
  await nombre(page).fill('Con conflicto')
  await guardar(page).click()
  await expect(page.getByRole('alert')).toContainText('La solicitud entra en conflicto')
  const recargar = page.getByRole('button', { name: 'Consultar nuevamente' })
  await recargar.click()
  const confirmacion = page.getByRole('dialog', { name: '¿Descartar los cambios y consultar nuevamente?' })
  await confirmacion.getByRole('button', { name: 'Cancelar' }).click()
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(nombre(page)).toHaveValue('Con conflicto')
  await expect(consultas(page)).toHaveText('0')
  await recargar.click()
  await confirmacion.getByRole('button', { name: 'Descartar' }).click()
  await expect(nombre(page)).toHaveValue('Registro 0')
  await expect(consultas(page)).toHaveText('0,0')
  expect(JSON.parse(await escrituras(page).textContent())).toHaveLength(1)
})

for (const [caso, mensaje] of [
  ['duplicado', 'El nombre ya existe.'],
  ['contrato', 'Ocurrió un error inesperado'],
  ['tiempo', 'No se pudo confirmar si el registro se actualizó.'],
  ['cancelada', 'No se pudo confirmar si el registro se actualizó.'],
]) {
  test(`conserva los cambios ante escritura ${caso} sin repetir PUT`, async ({ page }) => {
    await abrir(page, '/0?escritura=' + caso)
    await nombre(page).fill('Borrador persistente')
    await guardar(page).click()
    if (caso === 'tiempo' || caso === 'cancelada') {
      await expect(page.getByText(mensaje, { exact: false })).toBeVisible()
    } else {
      await expect(page.getByRole('alert')).toContainText(mensaje)
    }
    await expect(nombre(page)).toHaveValue('Borrador persistente')
    await expect(page.getByTestId('resultado')).toHaveCount(0)
    expect(JSON.parse(await escrituras(page).textContent())).toHaveLength(1)
    if (caso === 'duplicado') await expect(nombre(page)).toHaveAttribute('aria-invalid', 'true')
  })
}

test('protege el borrador al cambiar de ID, permite restablecer y comparte la guardia de salida', async ({ page }) => {
  await abrir(page)
  await nombre(page).fill('Antes de cambiar de ID')
  const cambiarId = page.getByRole('link', { name: 'Editar ABC-01' })
  await cambiarId.click()
  const descarte = page.getByRole('dialog', { name: '¿Descartar los cambios?' })
  await descarte.getByRole('button', { name: 'Cancelar' }).click()
  await expect(descarte).toBeHidden()
  await expect(nombre(page)).toHaveValue('Antes de cambiar de ID')
  await expect(consultas(page)).toHaveText('0')
  await cambiarId.click()
  await descarte.getByRole('button', { name: 'Descartar' }).click()
  await expect(nombre(page)).toHaveValue('Registro ABC-01')
  await expect(consultas(page)).toHaveText('0,ABC-01')

  await nombre(page).fill('Borrador restablecible')
  await page.getByRole('button', { name: 'Restablecer' }).click()
  const restablecer = page.getByRole('dialog', { name: '¿Restablecer los valores del formulario?' })
  await restablecer.getByRole('button', { name: 'Restablecer' }).click()
  await expect(nombre(page)).toHaveValue('Registro ABC-01')
  await expect(consultas(page)).toHaveText('0,ABC-01')

  await nombre(page).fill('Borrador antes de salir')
  await page.locator('.barra-acciones__grupo--secundario').getByRole('button', { name: 'Cancelar', exact: true }).click()
  await descarte.getByRole('button', { name: 'Descartar' }).click()
  await expect(page).toHaveURL(/#\/listado$/)
})

test('conserva cambios posteriores al envío y bloquea cambiar de ID durante el guardado', async ({ page }) => {
  await abrir(page, '/0?despues=listado&editarDurante=si')
  await nombre(page).fill('Enviado')
  await guardar(page).click()
  await expect(page.getByText('Guardando cambios.')).toBeVisible()
  await page.getByRole('link', { name: 'Editar ABC-01' }).click()
  await page.getByRole('button', { name: 'Cambiar desde otra sección' }).click()
  await expect(page.getByTestId('resultado')).toHaveText('200')
  await expect(nombre(page)).toHaveValue('Cambio posterior')
  await expect(page.getByText('Existen cambios sin guardar.')).toBeVisible()
  await expect(consultas(page)).toHaveText('0')
  await expect(guardar(page)).toBeEnabled()
})

for (const [destino, pathname] of [['detalle', '/detalle/ABC-01'], ['listado', '/listado']]) {
  test(`navega a ${destino} después de guardar`, async ({ page }) => {
    await abrir(page, '/ABC-01?despues=' + destino)
    await nombre(page).fill('Actualizado')
    await guardar(page).click()
    await expect.poll(() => new URL(page.url()).hash).toBe('#' + pathname)
  })
}

test('conserva la escritura si el router rechaza el destino y permite futuras ediciones', async ({ page }) => {
  await abrir(page, '/0?despues=detalle&bloquear=si')
  await nombre(page).fill('Actualizado')
  await guardar(page).click()
  await expect(page.getByText('Los cambios se guardaron. No fue posible abrir la página de destino.')).toBeVisible()
  await expect(page.getByTestId('resultado')).toHaveText('200')
  expect(JSON.parse(await escrituras(page).textContent())).toHaveLength(1)
  await nombre(page).fill('Otro cambio')
  await expect(guardar(page)).toBeEnabled()
})

test('usa una sola región principal en móvil y reacciona al tema y al idioma', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await abrir(page, '/ABC-01')
  await expect(nombre(page)).toHaveValue('Registro ABC-01')
  await expect(page.getByRole('main')).toHaveCount(1)
  await page.getByRole('button', { name: 'Oscuro' }).click()
  await expect(page.locator('html')).toHaveClass(/tema-oscuro/)
  await page.getByRole('combobox', { name: 'Idioma' }).selectOption('en-US')
  await expect(page.getByRole('heading', { level: 1, name: 'Edit' })).toBeVisible()
  await expect(page.getByLabel('Date', { exact: true })).toHaveValue('02/29/2024')
  await expect(page.getByRole('button', { name: 'Save changes', exact: true })).toBeVisible()
  expect(await page.locator('html').evaluate((elemento) => elemento.scrollWidth)).toBeLessThanOrEqual(375)
})
