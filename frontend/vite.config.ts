import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vitest/config'

// The API as `docker compose up` exposes it. Override with API_URL=http://localhost:8080 npm run dev
const api = process.env.API_URL ?? 'http://localhost:8081'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // The API has no CORS setup, so the browser only talks to this server, which forwards API paths.
    // Do not use these paths for pages: a page refresh on them would hit the API.
    proxy: {
      '/auth': api,
      '/accounts': api,
      '/transfers': api,
      '/transactions': api,
    },
  },
  test: { environment: 'jsdom' },
})
