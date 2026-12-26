import { after, pace, partAt, turn, type Parts, type Want } from './order'
import { keyOf, type Tape } from './tape'

/* Plays a film picture by picture. A video element cannot do what is needed here: on an iPhone it hangs for a moment whenever it jumps back,
   and with little battery it does not start by itself. So the pictures go to the decoder one by one, a few ahead of the clock,
   in whatever order the exercise wants. The hold comes round without anybody seeing where. */

/** pictures ready before their time: enough for a hiccup, few enough for the memory of a phone */
const AHEAD = 8
/** seconds without a single picture from the decoder: it has gone silent. Some do, without a word */
const SILENT = 2

interface Step { src: number; /** begins elsewhere: melt into it */ cut?: boolean }
export interface Shown extends Step { frame: VideoFrame }

/** what the last film found out: the next one begins that way at once */
let found = false

export const canPlay = () => typeof VideoDecoder !== 'undefined' && typeof EncodedVideoChunk !== 'undefined'

export class Reel {
  /** the picture on the screen */
  at: number
  /** times it had nothing to show when a picture was due */
  late = 0
  /** no decoder of this phone gives pictures: show her standing instead */
  dead = false
  /** what went wrong last, for the test */
  trouble = ''
  private readonly tape: Tape
  private readonly f: Parts
  private want: Want
  private decoder?: VideoDecoder
  private seq = 0
  /** given to the decoder and not back yet; without a step: only needed to get to a later one */
  private asked = new Map<number, Step | undefined>()
  private ready: Shown[] = []
  /** the last picture that was asked for, and the last one the decoder was given: a picture follows only on the one before it */
  private cursor: number
  private fed = -2
  private jump = false
  private clock = 0
  private hurry = 1
  private steady = 1
  private tries = 0
  private silent = 0
  /** the second way: decoded without the chip, and with more pictures under way, for a decoder that holds some back */
  private slow = found

  constructor(tape: Tape, f: Parts, start: number, want: Want) {
    this.tape = tape
    this.f = f
    this.want = want
    this.at = start
    this.cursor = start - 1
    this.open()
    this.ask({ src: start })
    this.cursor = start
    this.feed()
  }

  private open() {
    this.fed = -2
    this.asked.clear()
    const decoder: VideoDecoder = new VideoDecoder({
      output: (frame) => {
        this.silent = 0
        found = this.slow
        const n = frame.timestamp, step = this.asked.get(n)
        this.asked.delete(n)
        if (step && this.decoder === decoder) this.ready.push({ ...step, frame })
        else frame.close()
      },
      // the phone takes the decoder away while the app is in the background: begin anew at the picture that is shown
      error: (e) => { if (this.decoder === decoder) { this.trouble = String(e); this.again() } },
    })
    this.decoder = decoder
    decoder.configure({ codec: this.tape.codec, description: this.tape.description, optimizeForLatency: true, ...(this.slow ? { hardwareAcceleration: 'prefer-software' as const } : {}) })
  }

  private again() {
    this.drop()
    if (this.decoder?.state !== 'closed') try { this.decoder?.close() } catch { /* already gone */ }
    this.decoder = undefined
    this.silent = 0
    if (++this.tries > 3) {
      if (this.slow) { this.dead = true; return }
      this.slow = true
      this.tries = 0
    }
    this.open()
    this.cursor = this.at
    this.feed()
  }

  private ask(step?: Step, src = step!.src) {
    const { tape } = this, n = this.seq++
    this.asked.set(n, step)
    this.decoder!.decode(new EncodedVideoChunk({ type: tape.key[src] ? 'key' : 'delta', timestamp: n, data: tape.data.subarray(tape.at[src], tape.at[src] + tape.size[src]) }))
    this.fed = src
  }

  private waiting() { let n = this.ready.length; for (const s of this.asked.values()) if (s) n++; return n }

  private feed() {
    if (this.decoder?.state !== 'configured') { if (this.decoder?.state === 'closed') this.again(); return }
    while (this.waiting() < (this.slow ? AHEAD * 2 : AHEAD)) {
      const next = this.jump ? this.cursor : after(this.f, this.cursor, this.want)
      if (next === this.cursor && !this.jump) return
      if (next !== this.fed + 1 || this.fed < 0) for (let k = keyOf(this.tape, next); k < next; k++) this.ask(undefined, k)
      this.ask({ src: next, cut: this.jump })
      this.jump = false
      this.cursor = next
    }
  }

  private drop(from = 0) {
    this.ready.splice(from).forEach((r) => r.frame.close())
  }

  /** Something else is wanted from now on. */
  change(want: Want) {
    if (want === this.want) return
    this.want = want
    const { to, rate = 1 } = turn(this.f, this.at, want)
    this.hurry = rate
    if (to !== undefined) {
      this.drop()
      for (const n of this.asked.keys()) this.asked.set(n, undefined)
      this.cursor = to
      this.jump = true
    } else {
      // what was asked for ahead stays as far as it is still right
      let i = this.at, good = true
      this.ready.forEach((r, k) => { if (!good) return; const n = after(this.f, i, want); if (r.src === n) i = n; else { good = false; this.drop(k) } })
      for (const [n, s] of this.asked) { if (!s) continue; const w = after(this.f, i, want); if (good && s.src === w) i = w; else { good = false; this.asked.set(n, undefined) } }
      this.cursor = i
    }
    this.feed()
  }

  /** So many seconds of the hold are left: it comes round just in time. */
  last(seconds: number | undefined) { this.steady = seconds === undefined ? 1 : pace(this.f, seconds) }

  /** `dt` seconds later: the picture that is due now, if it is a new one. Whoever takes it closes it. */
  tick(dt: number): Shown | undefined {
    this.feed()
    if (this.dead) return undefined
    this.silent = this.asked.size && !this.ready.length ? this.silent + dt : 0
    if (this.silent > SILENT) { this.trouble = this.slow ? 'silent, also without the chip' : 'silent'; this.tries = 3; this.again() }
    this.clock = Math.min(this.clock + dt * this.f.fps * (partAt(this.f, this.at) === 'hold' ? (this.hurry > 1 ? this.hurry : this.steady) : 1), AHEAD)
    if (this.clock < 1) return undefined
    if (!this.ready.length) { if (this.waiting() || this.jump) this.late++; this.clock = 1; return undefined }
    let due: Shown | undefined, cut = false
    while (this.clock >= 1 && this.ready.length) {
      due?.frame.close()
      due = this.ready.shift()!
      cut ||= !!due.cut
      this.clock -= 1
    }
    this.at = due!.src
    if (this.at === this.f.in + this.f.hold) this.hurry = 1
    this.tries = 0
    this.feed()
    return { ...due!, cut }
  }

  /** still on its way to somewhere else, or arrived for good */
  get resting() { return !this.jump && !this.waiting() }

  close() {
    this.drop()
    const d = this.decoder
    this.decoder = undefined
    this.asked.clear()
    if (d && d.state !== 'closed') d.close()
  }
}
