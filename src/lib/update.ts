/* New versions: looked for when the app opens or comes back, taken only while nothing is going on. */
let reg: ServiceWorkerRegistration | undefined
let calm = true
let mine = false
let due = false
let soon: ReturnType<typeof setTimeout> | undefined

function take() {
  clearTimeout(soon)
  if (!calm) return
  // the new version is active: show it
  if (due) { due = false; location.reload(); return }
  // ask the browser every time: the event that announces a new version can come after it is already waiting
  if (!reg?.waiting || !navigator.serviceWorker.controller) return
  // not in the same moment: a page that has just come up still asks for its pictures, and that can keep the old version in charge
  soon = setTimeout(() => {
    if (!calm || !reg?.waiting) return
    mine = true
    reg.waiting.postMessage('now')
    soon = setTimeout(take, 4000)
  }, 1500)
}

/** a new version is about to take over: nothing more is fetched for this one, a busy worker would hold it up */
export const comes = () => calm && !!reg?.waiting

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