import { defineConfig } from '@playwright/test'
import configuracion from './playwright.config.js'

export default defineConfig({
  ...configuracion,
  testMatch: [
    'autenticacion.spec.js',
    'proteccion-rutas.spec.js',
    'contexto-empresarial.spec.js',
    'demostracion-produccion.spec.js',
  ],
  testIgnore: [],
  outputDir: 'test-results/seguridad',
  webServer: {
    command: 'npm run build && npm run preview -- --host 127.0.0.1 --port 5174 --strictPort',
    url: 'http://127.0.0.1:5174',
    reuseExistingServer: false,
    timeout: 60000,
  },
})
