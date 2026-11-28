import { expect, test } from '@playwright/test'

async function leerDimensiones(page) {
  return page.evaluate(() => {
    const raiz = getComputedStyle(document.documentElement)
    const campo = document.querySelector('.diagnostico-densidad__campo')
    const boton = document.querySelector('.diagnostico-densidad__boton')
    const fila = document.querySelector('.diagnostico-densidad__tabla tbody tr')
    const celda = document.querySelector('.diagnostico-densidad__tabla tbody td')
    const contenedor = document.querySelector('.diagnostico-densidad')

    return {
      campo: campo.getBoundingClientRect().height,
      boton: boton.getBoundingClientRect().height,
      fila: fila.getBoundingClientRect().height,
      paddingVertical: getComputedStyle(celda).paddingTop,
      paddingHorizontal: getComputedStyle(celda).paddingLeft,
      separacion: raiz.getPropertyValue('--erp-separacion-elementos').trim(),
      paddingContenedor: getComputedStyle(contenedor).paddingTop,
      paddingFormulario: raiz.getPropertyValue('--erp-padding-formulario').trim(),
      fondo: raiz.getPropertyValue('--erp-color-fondo').trim(),
    }
  })
}

test('usa dimensiones compactas predeterminadas y controles utilizables', async ({ page }) => {
  await page.goto('/')
  const seccion = page.getByTestId('diagnostico-densidades')
  await expect(seccion).toBeVisible()
  const campo = page.getByRole('textbox', { name: 'Campo de texto de ejemplo' })
  const boton = page.getByRole('button', { name: 'Botón de ejemplo' })
  const dimensiones = await leerDimensiones(page)

  expect(dimensiones).toMatchObject({
    campo: 32,
    boton: 32,
    fila: 36,
    paddingVertical: '6px',
    paddingHorizontal: '10px',
    separacion: '8px',
    paddingContenedor: '12px',
    paddingFormulario: '12px',
  })
  await expect(seccion).toBeVisible()
  await campo.fill('Texto funcional')
  await expect(campo).toHaveValue('Texto funcional')
  await boton.click()
  await expect(page.getByTestId('estado-interacciones-densidad')).toHaveText('Interacciones de densidad: 1')
  await campo.focus()
  await expect.poll(() => campo.evaluate((elemento) => getComputedStyle(elemento).outlineStyle)).toBe('solid')
})

test('cambia dimensiones reales entre compacta, normal y amplia', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('diagnostico-densidades')).toBeVisible()
  const aplicar = (densidad) => page.evaluate((nuevaDensidad) => {
    document.documentElement.classList.remove('densidad-compacta', 'densidad-normal', 'densidad-amplia')
    document.documentElement.classList.add(`densidad-${nuevaDensidad}`)
  }, densidad)

  const compacta = await leerDimensiones(page)
  await aplicar('normal')
  const normal = await leerDimensiones(page)
  await aplicar('amplia')
  const amplia = await leerDimensiones(page)
  await aplicar('compacta')
  const restaurada = await leerDimensiones(page)

  expect(normal.campo).toBeGreaterThan(compacta.campo)
  expect(normal.boton).toBeGreaterThan(compacta.boton)
  expect(normal.fila).toBeGreaterThan(compacta.fila)
  expect(amplia.campo).toBeGreaterThan(normal.campo)
  expect(amplia.boton).toBeGreaterThan(normal.boton)
  expect(amplia.fila).toBeGreaterThan(normal.fila)
  expect(restaurada).toEqual(compacta)
})

test('mantiene independientes las seis combinaciones de tema y densidad', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('diagnostico-densidades')).toBeVisible()
  const combinaciones = []

  for (const tema of ['claro', 'oscuro']) {
    for (const densidad of ['compacta', 'normal', 'amplia']) {
      const resultado = await page.evaluate(({ temaSeleccionado, densidadSeleccionada }) => {
        const raiz = document.documentElement
        raiz.classList.remove('tema-claro', 'tema-oscuro', 'densidad-compacta', 'densidad-normal', 'densidad-amplia')
        raiz.classList.add(`tema-${temaSeleccionado}`, `densidad-${densidadSeleccionada}`, 'clase-conservada')
        const estilo = getComputedStyle(raiz)
        return {
          tema: estilo.colorScheme,
          fondo: estilo.getPropertyValue('--erp-color-fondo').trim(),
          alturaCampo: estilo.getPropertyValue('--erp-altura-campo').trim(),
          clases: [...raiz.classList],
        }
      }, { temaSeleccionado: tema, densidadSeleccionada: densidad })

      combinaciones.push({ modo: tema, densidad, ...resultado })
    }
  }

  const alturas = { compacta: '32px', normal: '40px', amplia: '48px' }
  for (const combinacion of combinaciones) {
    expect(combinacion.tema).toBe(combinacion.modo === 'claro' ? 'light' : 'dark')
    expect(combinacion.fondo).toBe(combinacion.modo === 'claro' ? '#f1f5f9' : '#0f172a')
    expect(combinacion.alturaCampo).toBe(alturas[combinacion.densidad])
    expect(combinacion.clases).toContain(`tema-${combinacion.modo}`)
    expect(combinacion.clases).toContain(`densidad-${combinacion.densidad}`)
    expect(combinacion.clases).toContain('clase-conservada')
  }
})

test('mantiene el diagnóstico usable y sin desbordamiento a varios anchos', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('diagnostico-densidades')).toBeVisible()
  for (const ancho of [375, 768, 1440]) {
    await page.setViewportSize({ width: ancho, height: 900 })
    const medidas = await page.evaluate(() => {
      const documento = document.documentElement
      const tabla = document.querySelector('.diagnostico-densidad__tabla')
      const envoltura = document.querySelector('.diagnostico-densidad__tabla-contenedor')
      const celdaLarga = document.querySelector('.diagnostico-densidad__tabla tbody tr:last-child td:last-child')
      return {
        anchoDocumento: documento.scrollWidth,
        anchoVentana: window.innerWidth,
        tablaControlada: tabla.scrollWidth <= envoltura.clientWidth || getComputedStyle(envoltura).overflowX === 'auto',
        overflowTexto: getComputedStyle(celdaLarga).overflow,
        alturaCelda: celdaLarga.getBoundingClientRect().height,
        botonAncho: document.querySelector('.diagnostico-densidad__boton').getBoundingClientRect().width,
      }
    })
    expect(medidas.anchoDocumento).toBeLessThanOrEqual(medidas.anchoVentana)
    expect(medidas.tablaControlada).toBe(true)
    expect(medidas.overflowTexto).not.toBe('hidden')
    expect(medidas.alturaCelda).toBeGreaterThanOrEqual(36)
    expect(medidas.botonAncho).toBeGreaterThan(0)
    await expect(page.getByRole('textbox', { name: 'Campo de texto de ejemplo' })).toBeVisible()
  }
})
