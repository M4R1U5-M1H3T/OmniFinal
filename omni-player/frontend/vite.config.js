import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// ── Dev proxy config ──────────────────────────────────────────────────────────
// Set VITE_DEV_BACKEND in your local .env to override the default.
//
//   VITE_DEV_BACKEND=https://172.30.245.9:3001   (LAN / another machine)
//   VITE_DEV_BACKEND=https://localhost:3001       (local, USE_HTTPS=true)
//   VITE_DEV_BACKEND=http://localhost:3001        (local, USE_HTTPS=false)
//
// The proxy is only active during `vite dev`; production builds talk directly
// to VITE_API_URL (set as a Vercel environment variable).
// ─────────────────────────────────────────────────────────────────────────────

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const devBackend = env.VITE_DEV_BACKEND || 'https://localhost:3001'
  const isHttps    = devBackend.startsWith('https')

  return {
    plugins: [react()],
    server: {
      host: true,
      proxy: {
        '/api': {
          target: devBackend,
          changeOrigin: true,
          secure: !isHttps ? true : false, // accept self-signed certs for https targets
        },
        '/ws': {
          target: devBackend.replace(/^https/, 'wss').replace(/^http(?!s)/, 'ws'),
          ws: true,
          changeOrigin: true,
          secure: !isHttps ? true : false,
        },
      },
    },
  }
})
