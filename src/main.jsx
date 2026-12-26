import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import LimiteError from './components/LimiteError.jsx'

// Permite mostrar una pantalla propia cuando se abre la app sin internet.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(console.error)
}

// Tras publicar una versión nueva, a quien tenía la app abierta le faltan las partes
// antiguas: se recarga una vez para tomar la nueva. Si vuelve a fallar, lo muestra LimiteError.
window.addEventListener('vite:preloadError', () => {
  const ultima = Number(sessionStorage.getItem('recarga'))
  if (!navigator.onLine || Date.now() - ultima < 60000) return
  sessionStorage.setItem('recarga', Date.now())
  window.location.reload()
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LimiteError>
      <App />
    </LimiteError>
  </StrictMode>,
)
