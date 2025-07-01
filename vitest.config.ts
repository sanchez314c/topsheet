import { defineConfig } from 'vitest/config'
import path from 'path'

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      include: ['electron/**/*.ts', 'src/**/*.{ts,tsx}'],
      exclude: [
        'electron/ipc/providers/types.ts',
        'electron/main.ts',
        'electron/preload.ts',
        'src/main.tsx',
        'src/global.d.ts',
        'src/App.tsx',
        'src/components/settings/Settings.tsx',
      ],
      thresholds: {
        branches: 65,
        functions: 80,
        lines: 78,
        statements: 76,
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@electron': path.resolve(__dirname, './electron'),
    },
  },
})
