/* Keep the screen on during a session. */
let lock: WakeLockSentinel | null = null
let wanted = false

async function take() {
  if (!wanted || lock || document.visibilityState !== 'visible') return
  try {
    lock = await navigator.wakeLock.request('screen')
    lock.addEventListener('release', () => { lock = null })
  } catch { /* low battery or an old phone: the session still works */ }
}

export function keepAwake(on: boolean) {
  wanted = on
  if (on) void take()
  else { void lock?.release(); lock = null }
}

document.addEventListener('visibilitychange', () => { void take() })