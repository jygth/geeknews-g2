import { defineConfig } from 'vite'

// Packaged .ehpk builds must use relative asset paths.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? './' : '/',
  server: { host: true, port: 5175, strictPort: true },
  build: { target: 'esnext' },
}))
