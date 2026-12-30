import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './lib/tema'
import './index.css'
import './estilos/base.css'
import './estilos/estructura.css'
import './estilos/inicio.css'
import './estilos/paginas.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
