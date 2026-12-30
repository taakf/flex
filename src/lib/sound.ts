/* Short soft tones, made on the spot: no files. */
import type { Sound } from '@/engine/run'
import type { SoundMode } from '@/engine/types'

let ctx: AudioContext | null = null
let out: GainNode | null = null
let hum: AudioBufferSourceNode | null = null
let mode: SoundMode = 'on'
let bed = false
let talks = false
let own = false
/** until then a tone is heard */
let toned = 0
let cut: (() => void) | undefined

/** What to do when the phone takes the sound away in the middle of it: a call, an alarm, Siri. */
export const onCut = (f: () => void) => { cut = f; return () => { if (cut === f) cut = undefined } }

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
  return c === ctx && c.state === 'running' ? { ctx: c, level: bed ? 0.45 : 1, after: () => Math.max(0.05, toned + 0.16 - c.currentTime) } : null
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
      soft.frequency.value = 3200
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

/** One note: round at both ends, so that nothing clicks. `to`: it glides there. */
function note(freq: number, at: number, length: number, level: number, to = freq) {
  if (!ctx || !out) return
  const t = ctx.currentTime + at, end = t + length + 0.16, loud = ctx.createGain()
  loud.gain.setValueAtTime(0, t)
  loud.gain.linearRampToValueAtTime(level, t + 0.014)
  loud.gain.setValueAtTime(level, t + Math.max(length * 0.55, 0.015))
  loud.gain.exponentialRampToValueAtTime(0.0001, end)
  loud.connect(out)
  for (const [ratio, amp, kind] of [[1, 1, 'sine'], [2, 0.16, 'triangle']] as const) {
    const o = ctx.createOscillator(), g = ctx.createGain()
    o.type = kind
    o.frequency.setValueAtTime(freq * ratio, t)
    if (to !== freq) o.frequency.exponentialRampToValueAtTime(to * ratio, t + length * 0.8)
    g.gain.value = amp
    o.connect(g).connect(loud)
    o.start(t)
    o.stop(end + 0.03)
  }
  toned = Math.max(toned, t + length)
}

export type Heard = Sound | 'tick' | 'shot' | 'step'
/** What each of them means, for whoever wants to hear it. */
export const momentsOfSound: [Heard, string][] = [['start', 'Hold begins'], ['side', 'Other side'], ['change', 'New stretch'], ['press', 'Press'], ['release', 'Relax'], ['done', 'Finished']]

/** One family, all of them short: up means begin, down means let go, so they are told apart with closed eyes.
    start: hold it now. still: enough of in and out. side: other side, or once more. change: look, a new exercise.
    press, release, deeper: inside a hold. done: finished. step: a new step was reached. */
export function play(cue: Heard) {
  // before a photo nobody looks at the phone: with the voice alone the knocks are heard, too
  if (!ctx || (mode === 'off' && !(talks && (cue === 'tick' || cue === 'shot')))) return
  if (ctx.state !== 'running') void ctx.resume().catch(() => {})
  toned = ctx.currentTime
  switch (cue) {
    case 'start': note(392, 0, 0.2, 0.62, 587.33); break
    case 'still': note(329.63, 0, 0.18, 0.4); break
    case 'side': note(587.33, 0, 0.12, 0.5); note(440, 0.17, 0.15, 0.55); break
    case 'change': note(392, 0, 0.1, 0.46); note(493.88, 0.13, 0.1, 0.5); note(587.33, 0.26, 0.14, 0.54); break
    case 'press': note(220, 0, 0.07, 0.8); note(293.66, 0.1, 0.08, 0.8); break
    case 'release': note(523.25, 0, 0.28, 0.56, 311.13); break
    case 'deeper': note(293.66, 0, 0.16, 0.34); break
    // before a photo is taken: three soft knocks, and then the picture
    case 'tick': note(783.99, 0, 0.05, 0.36); break
    case 'shot': note(1046.5, 0, 0.05, 0.34); note(1567.98, 0.08, 0.1, 0.28); break
    case 'done': note(392, 0, 0.14, 0.5); note(523.25, 0.18, 0.14, 0.5); note(659.25, 0.36, 0.24, 0.52); break
    case 'step': note(392, 0, 0.1, 0.46); note(523.25, 0.13, 0.1, 0.48); note(659.25, 0.26, 0.1, 0.5); note(783.99, 0.39, 0.26, 0.52); note(523.25, 0.39, 0.26, 0.24); break
  }
}
