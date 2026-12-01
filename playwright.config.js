import { defineConfig } from '@playwright/test'
import process from 'node:process'

export default defineConfig({
  testDir: './pruebas/e2e',
  testIgnore: [
    '**/autenticacion.spec.js',
    '**/proteccion-rutas.spec.js',
    '**/contexto-empresarial.spec.js',
    '**/demostracion.spec.js',
    '**/crm-clasificacion-comercial.spec.js',
    '**/crm-cotizaciones.spec.js',
    '**/crm-presentacion.spec.js',
    '**/crm-asignaciones-cotizacion.spec.js',
    '**/crm-llamadas-cotizacion.spec.js',
    '**/demostracion-produccion.spec.js',
  ],
  use: { baseURL: 'http://127.0.0.1:5174', browserName: 'chromium', headless: true, channel: process.env.CANAL_NAVEGADOR_PRUEBAS || undefined },
  webServer: {
    command: [
      !process.env.PLAYWRIGHT_USAR_BUILD_EXISTENTE && 'VITE_FIXTURA_SESION_E2E=true npm run build -- --mode pruebas-e2e',
      'npm run preview -- --host 127.0.0.1 --port 5174 --strictPort',
    ].filter(Boolean).join(' && '),
    url: 'http://127.0.0.1:5174',
    reuseExistingServer: false,
    timeout: 60000,
  },
})
