import { defineConfig, mergeConfig } from 'vitest/config'
import configuracionVite from './vite.config.js'

export default mergeConfig(
  configuracionVite,
  defineConfig({
    test: {
      include: ['pruebas/unitarias/**/*.spec.js'],
    },
  }),
)
