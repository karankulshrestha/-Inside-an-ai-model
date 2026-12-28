import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// base './' so the built bundle works from any sub-path or static server.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    // the 3D engine is one lazily loaded chunk (see App.tsx)
    chunkSizeWarningLimit: 1600,
  },
})
