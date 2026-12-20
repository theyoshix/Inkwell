import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import { CrashBoundary } from './features/crashReports/CrashBoundary'
import { installCrashHandlers } from './features/crashReports/crashStore'
import { startRecentTracking } from './features/library/libraryStore'
import './app/theme.css'
import './ui/theme/skins/selene.css'
import './ui/theme/skins/solaris.css'
import './ui/theme/skins/hexshield.css'
import './ui/theme/skins/hardlight.css'
import './ui/theme/skins/ink-void.css'
import './ui/theme/skins/astrolabe.css'
import './ui/theme/skins/neon-rain.css'
import './ui/theme/skins/gentle-rain.css'
import './ui/theme/skins/contrast.css'

// Errors nothing else catches are kept as crash reports (Help → Crash reports…).
installCrashHandlers()
// The welcome screen's recent projects follow what's opened and saved.
startRecentTracking()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CrashBoundary area="Inkwell" scope="app">
      <App />
    </CrashBoundary>
  </StrictMode>,
)
