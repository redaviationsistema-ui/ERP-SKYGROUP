import process from 'node:process'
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
    ...configuracion.webServer,
    command: [
      !process.env.PLAYWRIGHT_USAR_BUILD_EXISTENTE && 'npm run build',
      `npm run preview -- --host 127.0.0.1 --port ${new URL(configuracion.use.baseURL).port} --strictPort`,
    ].filter(Boolean).join(' && '),
  },
})
