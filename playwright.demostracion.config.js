import process from 'node:process'
import { defineConfig } from '@playwright/test'
import configuracion from './playwright.config.js'

const puerto = Number(process.env.PUERTO_DEMOSTRACION_E2E ?? 5173)
if (!Number.isInteger(puerto) || puerto < 1024 || puerto > 65535) throw new RangeError('Puerto de demostración inválido.')
const url = `http://127.0.0.1:${puerto}`

export default defineConfig({
  ...configuracion,
  testMatch: ['demostracion.spec.js', 'inventario.spec.js', 'inventario-contratos.spec.js', 'inventario-partes.spec.js', 'lineas-negocio.spec.js', 'solicitudes-comerciales.spec.js', 'crm-clasificacion-comercial.spec.js', 'crm-cotizaciones.spec.js', 'crm-presentacion.spec.js', 'crm-asignaciones-cotizacion.spec.js', 'crm-llamadas-cotizacion.spec.js', 'crm-compromisos-cotizacion.spec.js', 'crm-historial-cotizacion.spec.js'],
  testIgnore: [],
  outputDir: 'test-results/demostracion',
  use: { ...configuracion.use, baseURL: url },
  webServer: {
    command: `VITE_MODO_DEMOSTRACION=true npm run dev:demostracion -- --port ${puerto} --strictPort`,
    url,
    reuseExistingServer: true,
    timeout: 60000,
  },
})
