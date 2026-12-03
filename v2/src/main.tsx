import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import './app/theme.css'
import './ui/theme/skins/selene.css'
import './ui/theme/skins/hexshield.css'
import './ui/theme/skins/contrast.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
