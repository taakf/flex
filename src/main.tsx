import { Component, StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { countLeft, rescue } from './engine/session'
import { startOffline } from './lib/update'

/** A page that cannot be drawn would stay black, also the next time. What was done of a session counts, it does not come back, and the app opens again: once by itself. */
class Net extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false }
  static getDerivedStateFromError = () => ({ broken: true })
  componentDidCatch() {
    rescue()
    try { if (!sessionStorage.broken) { sessionStorage.broken = '1'; location.reload() } } catch { /* private mode */ }
  }
  render() {
    return this.state.broken ? <button type="button" className="t-title fixed inset-0 px-6" onClick={() => location.reload()}>Something broke.<br />Tap to open Flex again.</button> : this.props.children
  }
}

try { countLeft(undefined, true) } catch { rescue() }

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Net><App /></Net>
  </StrictMode>,
)

startOffline()
// it started, with its style sheet: the next time a file is missing, index.html may try again
try {
  if (getComputedStyle(document.documentElement).getPropertyValue('--ink')) sessionStorage.removeItem('again')
  setTimeout(() => sessionStorage.removeItem('broken'), 10_000)
} catch { /* private mode */ }
