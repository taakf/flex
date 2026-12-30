/* Keep the screen on during a session. */
let lock: WakeLockSentinel | null = null
let wanted = false
/** the phone has not answered yet */
let asks = false

async function take() {
  if (!wanted || lock || asks || document.visibilityState !== 'visible') return
  asks = true
  try {
    const l = await navigator.wakeLock.request('screen')
    // meanwhile one has left: then the screen may go dark
    if (!wanted) { void l.release(); return }
    lock = l
    // the system can take it back while one still trains: then it is asked for once more
    l.addEventListener('release', () => { if (lock === l) lock = null; if (wanted && document.visibilityState === 'visible') setTimeout(() => void take(), 2000) })
  } catch { /* low battery or an old phone: the session still works */ } finally { asks = false }
}

/** `who`: one that is on its way out does not let the screen go dark for the one that has just come. */
let holds: unknown
export function keepAwake(on: boolean, who?: unknown) {
  if (on) holds = who
  else if (holds !== who) return
  wanted = on
  if (on) void take()
  else { void lock?.release(); lock = null }
}

document.addEventListener('visibilitychange', () => { void take() })