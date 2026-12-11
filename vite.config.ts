import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Local dogfood: ảnh tour/điểm tham quan nằm trong static resources của API
  // (demotravel-api/src/main/resources/static/images/), không có trong web. Ở
  // production web + API same-origin nên imageUrl() trả path trần là đủ; local
  // thì cần proxy các nhánh này về API. VITE_PROXY_TARGET đặt trong compose.
  server: {
    proxy: {
      '/images/tours': process.env.VITE_PROXY_TARGET ?? 'http://localhost:8080',
      '/images/attractions': process.env.VITE_PROXY_TARGET ?? 'http://localhost:8080',
      '/uploads': process.env.VITE_PROXY_TARGET ?? 'http://localhost:8080',
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
  },
})
