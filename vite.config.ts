import {defineConfig, configDefaults} from 'vitest/config'
import react from '@vitejs/plugin-react'

const productionPolicy = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ')

export default defineConfig({
  base: './',
  plugins: [
    react(),
    {
      name: 'production-content-policy',
      apply: 'build',
      transformIndexHtml: () => [{
        tag: 'meta',
        attrs: {'http-equiv': 'Content-Security-Policy', content: productionPolicy},
        injectTo: 'head-prepend',
      }],
    },
  ],
  server: {
    host: '127.0.0.1',
    port: 5184,
    strictPort: true,
    watch: {ignored: ['**/.tmp/**', '**/.vite-cache/**', '**/dist/**', '**/screenshots/**']},
  },
  test: {exclude: [...configDefaults.exclude, '**/.tmp/**', '**/e2e/**']},
})
