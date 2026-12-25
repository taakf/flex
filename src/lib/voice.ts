/* Says what to do out loud, if that is turned on: recorded sentences, one after the other. If one of them has no recording,
   or it cannot be fetched, the voice of the phone says the whole line: never two voices in one line. */
import type { Run } from '@/engine/run'
import { viewOf } from '@/engine/view'
import { recorded, sentences, silent } from './clips'
import { setTalk, speaker, wakeSound } from './sound'

let on = false
let best: SpeechSynthesisVoice | null = null
/** counts the lines: a new one silences the one before, also while that is still being fetched */
let line = 0
let playing: AudioBufferSourceNode[] = []
/** a breath between two sentences, in seconds */
const BREATH = 0.28
const synth = () => (typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null)

export function setVoice(yes: boolean) {
  on = yes
  setTalk(yes)
  if (!yes) hush()
}

/** Call from a tap: the first word must follow one. */
export function wakeVoice() {
  if (!on) return
  wakeSound()
  const s = synth()
  if (!s) return
  const mine = s.getVoices().filter((v) => v.lang.startsWith('en'))
  best = mine.find((v) => /premium|enhanced|natural/i.test(v.name)) ?? mine.find((v) => v.default) ?? mine.find((v) => v.localService && v.lang === 'en-US') ?? mine[0] ?? null
  const quiet = new SpeechSynthesisUtterance(' ')
  quiet.volume = 0
  s.speak(quiet)
}

// the last few stay decoded: every one takes some hundred kilobytes
const decoded = new Map<string, AudioBuffer>()
async function clip(ctx: AudioContext, url: string): Promise<AudioBuffer> {
  const known = decoded.get(url)
  if (known) { decoded.delete(url); decoded.set(url, known); return known }
  const r = await fetch(url)
  if (!r.ok) throw new Error(`${r.status} ${url}`)
  const b = await ctx.decodeAudioData(await r.arrayBuffer())
  decoded.set(url, b)
  if (decoded.size > 12) decoded.delete(decoded.keys().next().value!)
  return b
}

function silence() {
  line++
  for (const s of playing) { try { s.stop() } catch { /* not started yet */ } }
  playing = []
  const s = synth()
  // stopping right before speaking can swallow the new words on the iPhone: only when something is being said
  if (s && (s.speaking || s.pending)) s.cancel()
}

function phone(text: string) {
  const s = synth()
  if (!s) return
  const u = new SpeechSynthesisUtterance(text)
  if (best) u.voice = best
  u.lang = best?.lang ?? 'en-US'
  u.rate = 0.92
  s.speak(u)
}

export function say(text: string) {
  if (!on || !text) return
  silence()
  const mine = line, said = sentences(text).filter((x) => !silent(x)), urls = said.map(recorded), to = speaker()
  if (!said.length) return
  if (!to || urls.some((u) => !u)) { phone(said.join(' ')); return }
  const { ctx, level } = to
  Promise.all(urls.map((u) => clip(ctx, u!))).then((all) => {
    if (mine !== line || ctx.state !== 'running') return
    const loud = ctx.createGain()
    loud.gain.value = level
    loud.connect(ctx.destination)
    let at = ctx.currentTime + (speaker()?.after ?? 0.05)
    playing = all.map((b) => {
      const s = ctx.createBufferSource()
      s.buffer = b
      s.connect(loud)
      s.start(at)
      at += b.duration + BREATH
      return s
    })
  }).catch(() => { if (mine === line) phone(text) })
}

export const hush = silence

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
