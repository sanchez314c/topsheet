import { StrictMode } from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import { ResizeHandles } from './components/ResizeHandles.tsx'
import './styles/globals.css'

// Compositor chrome (Hyprland): the window IS the panel — the compositor rounds the
// corners and draws the shadow, so the CSS margin/shadow are removed (see globals.css).
if (window.electronAPI?.windowChrome === 'compositor') {
  document.documentElement.classList.add('compositor-chrome')
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    <ResizeHandles />
  </StrictMode>,
)
