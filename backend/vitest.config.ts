import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    globals: true,
    include: ['src/**/*.spec.ts'],
    exclude: ['src/tests/real-models-eval.spec.ts', '**/node_modules/**'],
  },
})
