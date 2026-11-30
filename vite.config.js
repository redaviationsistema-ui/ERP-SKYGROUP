import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

const limitarDemoALoopback = {
  name: 'limitar-demostracion-a-loopback',
  configResolved(configuracion) {
    if (configuracion.command !== 'serve' || configuracion.env.VITE_MODO_DEMOSTRACION !== 'true') return
    const host = configuracion.server.host
    if (![undefined, 'localhost', '127.0.0.1', '::1'].includes(host)) {
      throw new Error('El modo demostración solo puede ejecutarse en una interfaz loopback.')
    }
  },
}

export default defineConfig({
  plugins: [vue(), tailwindcss(), limitarDemoALoopback],
  server: { host: '127.0.0.1' },
  preview: { host: '127.0.0.1' },
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
})
