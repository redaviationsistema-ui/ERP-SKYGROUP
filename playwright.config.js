import { defineConfig } from '@playwright/test'
import process from 'node:process'

const puerto = Number(process.env.PUERTO_PREVIEW_E2E ?? 5174)
if (!Number.isInteger(puerto) || puerto < 1024 || puerto > 65535) throw new RangeError('Puerto de preview inválido.')
const url = `http://127.0.0.1:${puerto}`

export default defineConfig({
  testDir: './pruebas/e2e',
  testIgnore: [
    '**/autenticacion.spec.js',
    '**/proteccion-rutas.spec.js',
    '**/contexto-empresarial.spec.js',
    '**/demostracion.spec.js',
    '**/lineas-negocio.spec.js',
    '**/solicitudes-comerciales.spec.js',
    '**/crm-clasificacion-comercial.spec.js',
    '**/crm-cotizaciones.spec.js',
    '**/crm-presentacion.spec.js',
    '**/inventario.spec.js',
    '**/inventario-contratos.spec.js',
    '**/inventario-partes.spec.js',
    '**/crm-asignaciones-cotizacion.spec.js',
    '**/crm-llamadas-cotizacion.spec.js',
    '**/crm-compromisos-cotizacion.spec.js',
    '**/crm-historial-cotizacion.spec.js',
    '**/demostracion-produccion.spec.js',
  ],
  use: { baseURL: url, browserName: 'chromium', headless: true, channel: process.env.CANAL_NAVEGADOR_PRUEBAS || undefined },
  webServer: {
    command: [
      !process.env.PLAYWRIGHT_USAR_BUILD_EXISTENTE && 'VITE_FIXTURA_SESION_E2E=true npm run build -- --mode pruebas-e2e',
      `npm run preview -- --host 127.0.0.1 --port ${puerto} --strictPort`,
    ].filter(Boolean).join(' && '),
    url: url,
    reuseExistingServer: false,
    timeout: 60000,
  },
})
