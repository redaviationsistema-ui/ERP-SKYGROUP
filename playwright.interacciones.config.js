import { defineConfig } from '@playwright/test'
import configuracion from './playwright.config.js'

export default defineConfig({
  ...configuracion,
  outputDir: 'test-results/interacciones',
  testMatch: ['interacciones.e2e.js', 'listado.e2e.js', 'formulario-dinamico.e2e.js', 'creacion.e2e.js', 'edicion.e2e.js', 'detalle.e2e.js', 'acciones.e2e.js', 'crud-integracion.e2e.js'],
  use: {
    ...configuracion.use,
    baseURL: 'http://127.0.0.1:5173',
  },
  webServer: {
    ...configuracion.webServer,
    url: 'http://127.0.0.1:5173',
    command: 'npm run dev -- --host 127.0.0.1 --port 5173 --strictPort',
    reuseExistingServer: true,
  },
})
