/* Keep the screen on during a session. */
let lock: WakeLockSentinel | null = null
let wanted = false

async function take() {
  if (!wanted || lock || document.visibilityState !== 'visible') return
  try {
    lock = await navigator.wakeLock.request('screen')
    // the system can take it back while one still trains: then it is asked for once more
    lock.addEventListener('release', () => { lock = null; if (wanted && document.visibilityState === 'visible') setTimeout(() => void take(), 2000) })
  } catch { /* low battery or an old phone: the session still works */ }
}

export function keepAwake(on: boolean) {
  wanted = on
  if (on) void take()
  else { void lock?.release(); lock = null }
}

document.addEventListener('visibilitychange', () => { void take() })