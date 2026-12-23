/* Says what to do out loud, if that is turned on. Uses the voice that is already on the phone, so it also works offline. */
import type { Run } from '@/engine/run'
import { viewOf } from '@/engine/view'

let on = false
let best: SpeechSynthesisVoice | null = null
const synth = () => (typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null)

export function setVoice(yes: boolean) {
  on = yes
  if (!yes) synth()?.cancel()
}

/** Call from a tap: the first word must follow one. */
export function wakeVoice() {
  const s = synth()
  if (!on || !s) return
  const mine = s.getVoices().filter((v) => v.lang.startsWith('en'))
  best = mine.find((v) => /premium|enhanced|natural/i.test(v.name)) ?? mine.find((v) => v.default) ?? mine.find((v) => v.localService && v.lang === 'en-US') ?? mine[0] ?? null
  const quiet = new SpeechSynthesisUtterance(' ')
  quiet.volume = 0
  s.speak(quiet)
}

export function say(text: string) {
  const s = synth()
  if (!on || !s || !text) return
  // stopping right before speaking can swallow the new words on the iPhone: only when something is being said
  if (s.speaking || s.pending) s.cancel()
  const u = new SpeechSynthesisUtterance(text)
  if (best) u.voice = best
  u.lang = best?.lang ?? 'en-US'
  u.rate = 0.92
  s.speak(u)
}

export const hush = () => synth()?.cancel()

const sentence = (...parts: (string | undefined)[]) => parts.filter(Boolean).map((p) => p!.replace(/[.?!]?$/, (x) => x || '.')).join(' ')

/** What there is to say when the clock went from `before` to `now`. */
export function news(before: Run | null, now: Run): string {
  if (now.over) return 'Done.'
  if (now.phase === 'ask') return before?.phase === 'ask' ? '' : 'One question.'
  const v = viewOf(now)
  const was = before && now.n === before.n && before.phase !== 'ask' ? viewOf(before) : undefined
  if (v.figure === 'out') return was ? '' : sentence(v.line)
  if (!was || was.figure === 'out') {
    if (v.again) return sentence(v.again, v.side)
    // a warning is always said, not only shown
    return sentence(v.name, v.line, v.side, v.loud ? v.note : undefined, now.phase === 'wait' ? 'Tap when you are ready' : undefined)
  }
  if (now.phase !== 'work') return ''
  // what the feet do begins with the hold itself, and nobody looks at the phone then
  if (before!.phase !== 'work') return v.feet ? sentence(v.line) : ''
  if (v.press !== was.press) return v.press ? sentence(v.line) : ''
  if (v.line !== was.line && (v.figure === 'dip' || v.line.startsWith('Now stay'))) return sentence(v.line)
  return ''
}
