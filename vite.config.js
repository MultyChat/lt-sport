import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // MapLibre carga su "worker" (el que dibuja el mapa en segundo plano) con una
  // ruta relativa a su propio archivo; si Vite lo pre-empaqueta, esa ruta se rompe.
  optimizeDeps: { exclude: ['maplibre-gl'] },
  build: {
    rolldownOptions: {
      output: {
        // Las librerías van aparte: al publicar cambios nuestros, los teléfonos no las bajan otra vez.
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            { name: 'supabase', test: /node_modules[\\/]@supabase[\\/]/ },
          ],
        },
      },
    },
  },
  worker: { format: 'es' },
  test: { environment: 'jsdom', include: ['pruebas/**/*.test.{js,jsx}'] },
})
