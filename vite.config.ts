import {defineConfig, configDefaults} from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5184,
    strictPort: true,
    watch: {ignored: ['**/.tmp/**', '**/.vite-cache/**', '**/dist/**', '**/screenshots/**']},
  },
  test: {exclude: [...configDefaults.exclude, '**/.tmp/**', '**/e2e/**']},
})
