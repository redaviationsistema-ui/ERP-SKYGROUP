import { expect, test } from '@playwright/test'

const fixture = '/pruebas/e2e/utilidades/creacion.html'
const nombre = (page) => page.getByRole('textbox', { name: 'Nombre', exact: true })
const guardar = (page) => page.getByRole('button', { name: 'Guardar', exact: true })
const solicitudes = (page) => page.getByTestId('solicitudes')
const confirmar = (page) => page.getByRole('dialog', { name: '¿Descartar los cambios?' })

async function abrir(page, ruta = '/crear') {
  if (page.url().includes(fixture)) await page.goto('about:blank')
  await page.goto(`${fixture}#${ruta}`)
  await expect(page.getByRole('heading', { level: 1, name: 'Crear' })).toBeVisible()
}

test('inicia sin solicitudes, valida localmente y confirma un solo POST con los valores del payload', async ({ page }) => {
  await page.goto(fixture)
  await page.getByRole('link', { name: 'Abrir creación' }).click()
  await expect(page.getByRole('main')).toHaveCount(1)
  await expect(page.getByRole('heading', { level: 1, name: 'Crear' })).toBeVisible()
  await expect(nombre(page)).toHaveValue('')
  await expect(page.getByRole('spinbutton', { name: 'Cantidad' })).toHaveValue('0')
  await expect(solicitudes(page)).toHaveText('0')

  await guardar(page).click()
  await expect(page.getByRole('alert')).toContainText('Introduce un nombre.')
  await expect(solicitudes(page)).toHaveText('0')
  await nombre(page).fill('  Registro nuevo  ')
  await nombre(page).evaluate((entrada) => {
    entrada.form.requestSubmit()
    entrada.form.requestSubmit()
  })
  await expect(page.getByText('Guardando cambios.')).toBeVisible()
  await page.getByRole('link', { name: 'Ir al listado por el menú' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Crear' })).toBeVisible()
  await expect(page.getByTestId('resultado')).toHaveText('201')
  await expect(page.getByText('Los cambios se guardaron correctamente.')).toBeVisible()
  await expect(page.getByTestId('payload')).toHaveText('{"nombre":"Registro nuevo","cantidad":0}')
  await expect(guardar(page)).toBeDisabled()
  await expect(solicitudes(page)).toHaveText('1')
})

for (const [respuesta, mensaje] of [
  ['duplicado', 'El nombre ya existe.'],
  ['conflicto', 'La solicitud entra en conflicto'],
  ['contrato', 'Ocurrió un error inesperado'],
]) {
  test(`presenta el error ${respuesta} y conserva el borrador`, async ({ page }) => {
    await abrir(page, '/crear?respuesta=' + respuesta)
    await nombre(page).fill('Mi borrador')
    await guardar(page).click()
    await expect(page.getByRole('alert')).toContainText(mensaje)
    await expect(page.getByText('Traza interna de prueba')).toHaveCount(0)
    await expect(page.getByTestId('resultado')).toHaveCount(0)
    await expect(nombre(page)).toHaveValue('Mi borrador')
    await expect(solicitudes(page)).toHaveText('1')
    if (respuesta === 'duplicado') await expect(nombre(page)).toHaveAttribute('aria-invalid', 'true')
  })
}

for (const respuesta of ['red', 'tiempo', 'cancelada']) {
  test(`trata ${respuesta} como escritura incierta y conserva los valores`, async ({ page }) => {
    await abrir(page, '/crear?respuesta=' + respuesta)
    await nombre(page).fill('Mi borrador')
    await guardar(page).click()
    await expect(page.getByText('No se pudo confirmar si el registro se creó.', { exact: false })).toBeVisible()
    await expect(page.getByTestId('resultado')).toHaveCount(0)
    await expect(nombre(page)).toHaveValue('Mi borrador')
    await expect(solicitudes(page)).toHaveText('1')
  })
}

test('habilita destinos explícitos tras la confirmación y acepta identificador numérico cero', async ({ page }) => {
  await abrir(page, '/crear/detalle?notificar=si')
  await nombre(page).fill('Abrir el detalle')
  await guardar(page).click()
  await expect(page).toHaveURL(/#\/detalle\/0$/)
  await expect(page.getByRole('heading', { name: 'Detalle del registro 0' })).toBeVisible()
  await expect(page.getByText('Registro creado correctamente.')).toBeVisible()

  await abrir(page, '/crear/listado?respuesta=normal')
  await nombre(page).fill('Volver al listado')
  await guardar(page).click()
  await expect(page).toHaveURL(/#\/listado$/)

  await abrir(page, '/crear/nuevo')
  await nombre(page).fill('Preparar otro')
  await guardar(page).click()
  await expect(nombre(page)).toHaveValue('')
  await expect(solicitudes(page)).toHaveText('1')
  await expect(guardar(page)).toBeEnabled()
})

test('conserva el 204 sin inventar un identificador y conserva el 201 si la navegación falla', async ({ page }) => {
  await abrir(page, '/crear/detalle?respuesta=vacia')
  await nombre(page).fill('Sin identificador')
  await guardar(page).click()
  await expect(page.getByTestId('resultado')).toHaveText('204')
  await expect(page.getByText('La respuesta no incluyó un identificador', { exact: false })).toBeVisible()
  await expect(page).toHaveURL(/#\/crear\/detalle/)

  await abrir(page, '/crear/detalle?bloquear=si')
  await nombre(page).fill('Destino bloqueado')
  await guardar(page).click()
  await expect(page.getByText('No fue posible abrir la página de destino.', { exact: false })).toBeVisible()
  await expect(page.getByTestId('resultado')).toHaveText('201')
  await expect(nombre(page)).toHaveValue('Destino bloqueado')
  await expect(guardar(page)).toBeDisabled()
  await expect(solicitudes(page)).toHaveText('1')
})

test('mantiene pendientes las ediciones posteriores al POST y evita preparar otro registro encima', async ({ page }) => {
  await abrir(page, '/crear/nuevo?editarDurante=si')
  await nombre(page).fill('Enviado')
  await guardar(page).click()
  await expect(solicitudes(page)).toHaveText('1')
  await page.getByRole('button', { name: 'Cambiar desde otra sección' }).click()
  await expect(page.getByTestId('resultado')).toHaveText('201')
  await expect(nombre(page)).toHaveValue('Cambio posterior')
  await expect(page.getByText('Existen cambios sin guardar.')).toBeVisible()
})

test('ofrece descarte único al cancelar, regresar o navegar mediante el menú', async ({ page }) => {
  await abrir(page)
  await page.getByRole('button', { name: 'Cancelar' }).click()
  await expect(page).toHaveURL(/#\/listado$/)
  await expect(confirmar(page)).toHaveCount(0)

  await page.getByRole('link', { name: 'Abrir creación' }).click()
  await nombre(page).fill('Cambios pendientes')
  await page.getByRole('button', { name: 'Regresar' }).click()
  await expect(confirmar(page)).toHaveCount(1)
  await confirmar(page).getByRole('button', { name: 'Cancelar' }).click()
  await expect(confirmar(page)).toBeHidden()
  await expect(nombre(page)).toHaveValue('Cambios pendientes')
  await page.getByRole('link', { name: 'Ir al listado por el menú' }).click()
  await expect(confirmar(page)).toHaveCount(1)
  await confirmar(page).getByRole('button', { name: 'Descartar' }).click()
  await expect(page).toHaveURL(/#\/listado$/)
  await expect(confirmar(page)).toHaveCount(0)
  await page.getByRole('link', { name: 'Abrir creación' }).click()
  await expect(nombre(page)).toHaveValue('')
  await nombre(page).fill('Cambios antes de volver')
  await page.goBack()
  await expect(confirmar(page)).toHaveCount(1)
  await confirmar(page).getByRole('button', { name: 'Descartar' }).click()
  await expect(page).toHaveURL(/#\/listado$/)
})

test('restablece valores, errores y campos tocados con confirmación y sin solicitudes adicionales', async ({ page }) => {
  await abrir(page, '/crear?respuesta=duplicado')
  await nombre(page).fill('Duplicado')
  await guardar(page).click()
  await expect(nombre(page)).toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByTestId('tocados')).toHaveText('1')
  await page.getByRole('button', { name: 'Restablecer' }).click()
  const restablecer = page.getByRole('dialog', { name: '¿Restablecer los valores del formulario?' })
  await restablecer.getByRole('button', { name: 'Cancelar' }).click()
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(nombre(page)).toHaveValue('Duplicado')
  await page.getByRole('button', { name: 'Restablecer' }).click()
  await restablecer.getByRole('button', { name: 'Restablecer' }).click()
  await expect(nombre(page)).toHaveValue('')
  await expect(nombre(page)).not.toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(page.getByTestId('tocados')).toHaveText('0')
  await expect(solicitudes(page)).toHaveText('1')
})

test('mantiene la página usable en móvil con tema oscuro y cambio de idioma', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await abrir(page)
  await page.getByRole('button', { name: 'Oscuro' }).click()
  await expect(page.locator('html')).toHaveClass(/tema-oscuro/)
  await page.getByRole('combobox', { name: 'Idioma' }).selectOption('en-US')
  await expect(page.getByRole('heading', { level: 1, name: 'Create' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeInViewport()
  expect(await page.locator('html').evaluate((elemento) => elemento.scrollWidth)).toBeLessThanOrEqual(375)
})
