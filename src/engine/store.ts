import { useSyncExternalStore } from 'react'
import type { State } from './types'

const KEY = 'flex.v1'

export const fresh = (): State => ({ v: 1, log: [], tracks: {}, seen: [], sound: 'on' })

/** Accept only what looks like our own data; anything else becomes a fresh start instead of a crash. */
export function parse(text: string | null): State | null {
  if (!text) return null
  try {
    const x = JSON.parse(text) as Partial<State>
    if (x.v !== 1 || !Array.isArray(x.log) || !x.tracks || typeof x.tracks !== 'object') return null
    const log = x.log.filter((e) => e && /^\d{4}-\d\d-\d\d$/.test(e.d) && typeof e.s === 'string')
    return { ...fresh(), ...x, log } as State
  } catch { return null }
}

let state: State = parse(typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY)) ?? fresh()
const listeners = new Set<() => void>()

export const getState = () => state

export function update(change: (s: State) => State) {
  state = change(state)
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* storage full or blocked: keep going in memory */ }
  listeners.forEach((l) => l())
}

export function useStore(): State {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, getState)
}

/** Ask the phone not to clear our data. Works best after a tap, on the home screen. */
export function keepData() {
  void navigator.storage?.persist?.().catch(() => false)
}

export const exportText = () => JSON.stringify(state)