import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // MapLibre carga su "worker" (el que dibuja el mapa en segundo plano) con una
  // ruta relativa a su propio archivo; si Vite lo pre-empaqueta, esa ruta se rompe.
  optimizeDeps: { exclude: ['maplibre-gl'] },
  worker: { format: 'es' },
  test: { environment: 'jsdom', include: ['pruebas/**/*.test.{js,jsx}'] },
})
