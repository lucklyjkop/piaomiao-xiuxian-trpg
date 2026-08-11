import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  base: '/piaomiao-xiuxian-trpg/',
  plugins: [vue()],
  server: {
    port: 5173,
    host: true
  }
})
