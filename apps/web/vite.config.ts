import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    strictPort: false,
    host: '127.0.0.1',
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3003',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/api/, ''),
        timeout: 10000,
        configure: (proxy) => {
          proxy.on('error', (err, _req, _res) => {
            const code = (err as NodeJS.ErrnoException).code
            if (code === 'ECONNREFUSED') {
              console.warn(
                `[vite] api-gateway (127.0.0.1:3003) is not reachable. ` +
                `Start it with: docker compose -f infra/docker/docker-compose.yml up -d api-gateway`,
              )
            } else {
              console.error(`[vite] proxy error:`, err.message)
            }
          })
          proxy.on('proxyReq', (_proxyReq, req, _res) => {
            console.log(`[vite] proxy → ${req.method} ${req.url}`)
          })
          proxy.on('proxyRes', (proxyRes, req) => {
            if (proxyRes.statusCode && proxyRes.statusCode >= 400) {
              console.warn(
                `[vite] proxy ← ${proxyRes.statusCode} ${req.method} ${req.url}`,
              )
            }
          })
        },
      },
    },
  },
})
