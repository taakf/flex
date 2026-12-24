import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { countLeft } from './engine/session'
import { startOffline } from './lib/update'

countLeft()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

startOffline()
// it started: the next time a file is missing, index.html may try again
try { sessionStorage.removeItem('again') } catch { /* private mode */ }
