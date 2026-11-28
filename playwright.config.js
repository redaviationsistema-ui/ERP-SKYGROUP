import { env } from 'node:process'
import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './pruebas/e2e',
  use: { baseURL: 'http://127.0.0.1:5174', browserName: 'chromium', headless: true, channel: env.CANAL_NAVEGADOR_PRUEBAS || undefined },
  webServer: {
    command: env.PLAYWRIGHT_SERVIDOR_DESARROLLO
      ? 'npm run dev -- --host 127.0.0.1 --port 5174 --strictPort --bypass-lock'
      : [
          !env.PLAYWRIGHT_USAR_BUILD_EXISTENTE && 'npm run build',
          'npm run preview -- --host 127.0.0.1 --port 5174 --strictPort',
        ].filter(Boolean).join(' && '),
    url: 'http://127.0.0.1:5174',
    reuseExistingServer: false,
    timeout: 60000,
  },
})
