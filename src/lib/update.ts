/* New versions: looked for when the app opens or comes back, taken only while nothing is going on. */
let waiting: ServiceWorker | null = null
let calm = true
let mine = false
let due = false

function take() {
  if (!calm) return
  // the new version is active: show it
  if (due) { due = false; location.reload(); return }
  if (!waiting) return
  mine = true
  waiting.postMessage('now')
  waiting = null
}

/** false during a session */
export function mayUpdate(yes: boolean) {
  calm = yes
  take()
}

export function startOffline() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  // the switch can come a little after we asked for it, so a session may have started: then it waits
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (mine) { mine = false; due = true; take() } })
  void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL, updateViaCache: 'none' }).then((reg) => {
    const found = (w: ServiceWorker | null) => {
      if (!w) return
      const ready = () => { if (w.state === 'installed' && navigator.serviceWorker.controller) { waiting = w; take() } }
      ready()
      w.addEventListener('statechange', ready)
    }
    found(reg.waiting)
    reg.addEventListener('updatefound', () => found(reg.installing))
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void reg.update().catch(() => {}) })
  }).catch(() => { /* private mode: works online only */ })
}