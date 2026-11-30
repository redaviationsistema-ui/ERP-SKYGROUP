import { defineConfig } from '@playwright/test'
import configuracion from './playwright.config.js'

export default defineConfig({
  ...configuracion,
  testMatch: 'demostracion.spec.js',
  testIgnore: [],
  outputDir: 'test-results/demostracion',
  use: { ...configuracion.use, baseURL: 'http://127.0.0.1:5173' },
  webServer: {
    command: 'VITE_MODO_DEMOSTRACION=true npm run dev:demostracion -- --port 5173 --strictPort',
    url: 'http://127.0.0.1:5173',
    reuseExistingServer: true,
    timeout: 60000,
  },
})
