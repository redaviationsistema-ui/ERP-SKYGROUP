import { defineConfig } from '@playwright/test'
import configuracion from './playwright.interacciones.config.js'

export default defineConfig({
  ...configuracion,
  outputDir: 'test-results/retroalimentacion',
  testMatch: 'retroalimentacion.e2e.js',
})
