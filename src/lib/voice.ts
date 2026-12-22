/* Says the exercises out loud, if that is turned on in Settings. Uses the voice that is already on the phone, so it also works offline. */
import type { Run } from '@/engine/run'
import { beatNow } from '@/engine/run'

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

/** What there is to say when the clock went from `before` to `now`. */
export function news(before: Run | null, now: Run): string {
  if (now.over) return 'Done'
  const item = now.items[now.n]
  if (!before || now.n !== before.n) {
    const last = now.items[now.n - 1]
    if (!before || last?.ex.id !== item.ex.id) return `${item.ex.name}. ${item.ex.cue}.`
    return item.side && last.side !== item.side ? 'Other side' : 'Once more'
  }
  const beat = beatNow(now)
  if (beat && beat !== beatNow(before)) return beat.text
  if (now.phase === 'work' && item.move && !item.ex.tempo && before.t < item.move && now.t >= item.move) return 'Now stay'
  return ''
}