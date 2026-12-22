/* New versions: looked for when the app opens or comes back, taken only while nothing is going on. */
let reg: ServiceWorkerRegistration | undefined
let calm = true
let mine = false
let due = false

function take() {
  if (!calm) return
  // the new version is active: show it
  if (due) { due = false; location.reload(); return }
  // ask the browser every time: the event that announces a new version can come after it is already waiting
  if (!reg?.waiting || !navigator.serviceWorker.controller) return
  mine = true
  reg.waiting.postMessage('now')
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
  void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL, updateViaCache: 'none' }).then((r) => {
    reg = r
    const look = () => { r.installing?.addEventListener('statechange', take); take() }
    look()
    r.addEventListener('updatefound', look)
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { take(); void r.update().catch(() => {}) } })
  }).catch(() => { /* private mode: works online only */ })
}