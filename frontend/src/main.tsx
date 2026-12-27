import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'

const render = () =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )

// Wersja demo (GitHub Pages) działa bez backendu; w zwykłym buildzie ten kod jest pomijany.
if (import.meta.env.VITE_DEMO === 'true') {
  import('./demo/server').then(({ installDemoServer }) => {
    installDemoServer()
    render()
  })
} else {
  render()
}
