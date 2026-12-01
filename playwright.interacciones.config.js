import process from 'node:process'
import { defineConfig } from '@playwright/test'
import configuracion from './playwright.config.js'

const puerto = Number(process.env.PUERTO_INTERACCIONES_E2E ?? 5173)
if (!Number.isInteger(puerto) || puerto < 1024 || puerto > 65535) throw new RangeError('Puerto de interacciones inválido.')
const url = `http://127.0.0.1:${puerto}`

export default defineConfig({
  ...configuracion,
  outputDir: 'test-results/interacciones',
  testMatch: ['interacciones.e2e.js', 'listado.e2e.js', 'formulario-dinamico.e2e.js', 'creacion.e2e.js', 'edicion.e2e.js', 'detalle.e2e.js', 'acciones.e2e.js', 'crud-integracion.e2e.js'],
  use: {
    ...configuracion.use,
    baseURL: url,
  },
  webServer: {
    ...configuracion.webServer,
    url: url,
    command: `npm run dev -- --host 127.0.0.1 --port ${puerto} --strictPort`,
    reuseExistingServer: true,
  },
})
