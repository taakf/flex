/* Soft sounds made on the spot (no files): tones like a small singing bowl. */
import type { Sound } from '@/engine/run'
import type { SoundMode } from '@/engine/types'

let ctx: AudioContext | null = null
let out: GainNode | null = null
let hum: AudioBufferSourceNode | null = null
let mode: SoundMode = 'on'
let bed = false
let talks = false
let own = false
let toned = 0
let cut: (() => void) | undefined

/** What to do when the phone takes the sound away in the middle of it: a call, an alarm, Siri. */
export const onCut = (f?: () => void) => { cut = f }

type AudioSessionNav = Navigator & { audioSession?: { type: string } }

/** iPhone: "playback" is heard even when the phone is on silent but stops other music; "ambient" plays along with music but is mute on silent.
    In bed somebody may be asleep next to you: there the silent switch counts. */
function kind() {
  const nav = navigator as AudioSessionNav
  try { if (nav.audioSession) nav.audioSession.type = own || bed ? 'ambient' : 'playback' } catch { /* older iPhones */ }
}

/** `music`: the user's own music goes on under it, also when only the voice is on. */
export function setSound(m: SoundMode, inBed = false, music = m === 'music') {
  mode = m
  own = music || m === 'music'
  bed = inBed
  if (ctx) kind()
  if (m === 'off' && !talks) sleepSound()
}

/** The voice needs the speaker, too, also when the tones are off. */
export function setTalk(yes: boolean) {
  talks = yes
  if (!yes && mode === 'off') sleepSound()
}

/** What the voice plays through: past the filter that makes the tones soft. Right after a tap the sound of the phone may still be waking up: that is
    waited for, but not for long. `after`: seconds to wait so that a tone and the first word do not meet. */
export async function speaker(): Promise<{ ctx: AudioContext; level: number; after: () => number } | null> {
  const c = ctx
  if (!c) return null
  if (c.state !== 'running') void c.resume().catch(() => {})
  for (const until = performance.now() + 700; c === ctx && c.state !== 'running' && performance.now() < until;) await new Promise((r) => { setTimeout(r, 30) })
  return c === ctx && c.state === 'running' ? { ctx: c, level: bed ? 0.45 : 1, after: () => Math.max(0.05, toned + 0.7 - c.currentTime) } : null
}

/** Call from a tap: phones only allow sound after one. */
export function wakeSound() {
  if (mode === 'off' && !talks) return
  kind()
  if (!ctx) {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return
    // a phone that gives no sound right now: the session begins all the same
    try {
      ctx = new Ctx()
      out = ctx.createGain()
      out.gain.value = bed ? 0.3 : 0.55
      const soft = ctx.createBiquadFilter()
      soft.type = 'lowpass'
      soft.frequency.value = 2400
      out.connect(soft).connect(ctx.destination)
      const mine = ctx
      let ran = false
      mine.onstatechange = () => {
        if (mine !== ctx || document.visibilityState !== 'visible') return
        if (mine.state === 'running') ran = true
        // it does not come back by itself on every iPhone: a new one begins with the next tap
        else if (ran) { sleepSound(); cut?.() }
      }
    } catch { ctx = null; out = null; return }
  }
  if (ctx.state !== 'running') void ctx.resume().catch(() => {})
  if (!hum) {
    // a silent loop: otherwise the phone puts the sound to sleep between two tones
    hum = ctx.createBufferSource()
    hum.buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    hum.loop = true
    hum.connect(ctx.destination)
    hum.start()
  }
}

/** After a session, or when the app is left: give the speaker back, so the user's music can go on. */
export function sleepSound(after = 200) {
  hum?.stop()
  hum = null
  toned = 0
  if (ctx) { const c = ctx; ctx = null; out = null; setTimeout(() => void c.close().catch(() => {}), after) }
}

if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') sleepSound() })

function tone(freq: number, at: number, length: number, level: number) {
  if (!ctx || !out) return
  const t = ctx.currentTime + at
  const partials: [ratio: number, amp: number, life: number][] = [[1, 1, 1], [2, 0.28, 0.7], [2.74, 0.15, 0.42], [5.1, 0.04, 0.2]]
  for (const [ratio, amp, life] of partials) {
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.frequency.value = freq * ratio
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(level * amp, t + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, t + length * life)
    o.connect(g).connect(out)
    o.start(t)
    o.stop(t + length * life + 0.05)
  }
}

/** start: hold it now. still: enough of in and out. side: other side, or once more. change: look, a new exercise.
    press, release, deeper: inside a hold. done: finished. */
export function play(cue: Sound | 'tick' | 'shot') {
  // before a photo nobody looks at the phone: with the voice alone the knocks are heard, too
  if (!ctx || (mode === 'off' && !(talks && (cue === 'tick' || cue === 'shot')))) return
  if (ctx.state !== 'running') void ctx.resume().catch(() => {})
  toned = ctx.currentTime
  switch (cue) {
    case 'start': tone(392, 0, 2.6, 0.5); break
    case 'still': tone(261.63, 0, 2.6, 0.34); break
    case 'side': tone(523.25, 0, 1.5, 0.4); tone(392, 0.3, 2.2, 0.4); break
    case 'change': tone(392, 0, 1.4, 0.36); tone(523.25, 0.26, 1.6, 0.38); tone(659.25, 0.52, 2.4, 0.38); break
    // up for press, down for let go: told apart with closed eyes
    case 'press': tone(329.63, 0, 0.9, 0.34); tone(493.88, 0.2, 1.3, 0.36); break
    case 'release': tone(493.88, 0, 0.9, 0.3); tone(246.94, 0.2, 2.2, 0.4); break
    case 'deeper': tone(293.66, 0, 1.8, 0.24); break
    // before a photo is taken: three soft knocks, and then the picture
    case 'tick': tone(783.99, 0, 0.35, 0.26); break
    case 'shot': tone(1046.5, 0, 0.5, 0.24); tone(1567.98, 0.07, 0.9, 0.2); break
    case 'done': tone(261.63, 0, 4.4, 0.42); tone(392, 0.24, 4.2, 0.34); tone(523.25, 0.5, 4.4, 0.3); break
  }
}