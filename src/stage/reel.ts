import { keyOf, type Tape } from './tape'

/* Gives any picture of a film, a few of them ahead of the clock. A video element cannot do what is needed here: on an iPhone it hangs for a moment
   whenever it jumps, and with little battery it does not start by itself. So the pictures go to the decoder one by one, and the clock of the
   session decides which one is seen: she can never be earlier or later than the seconds on the screen. */

/** pictures ready before their time: enough for a hiccup, few enough for the memory of a phone */
const AHEAD = 8
/** so far ahead it is quicker to go through the pictures in between than to begin elsewhere */
const NEAR = 12

export const canPlay = () => typeof VideoDecoder !== 'undefined' && typeof EncodedVideoChunk !== 'undefined'

export class Reel {
  /** the picture that was handed out last */
  shown = -1
  /** times it had nothing new to show although a picture was due */
  late = 0
  /** this phone does not play it, whatever is tried: the photograph guides */
  gone = false
  private readonly tape: Tape
  private decoder?: VideoDecoder
  private seq = 0
  /** given to the decoder and not back yet: which picture it is */
  private asked = new Map<number, number>()
  private ready = new Map<number, VideoFrame>()
  /** the last picture the decoder was given; nothing before `low` is needed any more */
  private fed = -1
  private low = Infinity
  private tries = 0
  private soon?: ReturnType<typeof setTimeout>

  constructor(tape: Tape) {
    this.tape = tape
    this.open()
  }

  private open() {
    this.asked.clear()
    this.fed = -1
    this.low = Infinity
    const decoder: VideoDecoder = new VideoDecoder({
      output: (frame) => {
        const n = this.asked.get(frame.timestamp)
        this.asked.delete(frame.timestamp)
        if (n === undefined || n < this.low || this.decoder !== decoder) { frame.close(); return }
        this.ready.get(n)?.close()
        this.ready.set(n, frame)
        this.tries = 0
      },
      // the phone takes the decoder away while the app is in the background: open a new one
      error: () => { if (this.decoder === decoder) this.again() },
    })
    this.decoder = decoder
    // the video part of the phone can be taken or refuse: after two tries the phone may do it without
    decoder.configure({ codec: this.tape.codec, description: this.tape.description, optimizeForLatency: true, hardwareAcceleration: this.tries > 2 ? 'prefer-software' : 'no-preference' })
  }

  private again() {
    this.empty()
    const d = this.decoder
    this.decoder = undefined
    if (d && d.state !== 'closed') try { d.close() } catch { /* already gone */ }
    // twice at once, then with more and more time in between; meanwhile the photograph guides
    if (++this.tries < 3) this.open()
    else if (this.tries <= 6) this.soon = setTimeout(() => this.open(), 200 * 2 ** (this.tries - 3))
    else this.gone = true
  }

  private empty() {
    for (const f of this.ready.values()) f.close()
    this.ready.clear()
  }

  has(n: number) { return this.shown === n || this.ready.has(n) }

  /** Have the pictures from n on ready soon. */
  prepare(n: number) {
    const { tape, decoder: d } = this, all = tape.at.length
    if (!d) return
    if (d.state === 'closed') { this.again(); return }
    if (n < (this.shown < 0 ? this.low : this.shown) || n > this.fed + NEAR) {
      // elsewhere: it begins at the key picture before
      this.empty()
      this.asked.clear()
      this.fed = keyOf(tape, n) - 1
      this.shown = -1
      this.low = n
    } else if (this.shown >= 0) this.low = this.shown + 1
    while (this.fed < Math.min(n + AHEAD, all - 1) && d.decodeQueueSize < 2 * NEAR) {
      const k = ++this.fed, seq = this.seq++
      this.asked.set(seq, k)
      d.decode(new EncodedVideoChunk({ type: tape.key[k] ? 'key' : 'delta', timestamp: seq, data: tape.data.subarray(tape.at[k], tape.at[k] + tape.size[k]) }))
    }
  }

  /** The picture that is due: n, or while that is not ready the last one before it. Nothing if it is on the screen already. Whoever takes it closes it. */
  want(n: number): VideoFrame | undefined {
    this.prepare(n)
    let best = -1
    for (const k of this.ready.keys()) if (k <= n && k > best) best = k
    if (best < 0 || best === this.shown) { if (this.shown !== n) this.late++; return undefined }
    const frame = this.ready.get(best)!
    for (const [k, f] of this.ready) if (k <= best) { this.ready.delete(k); if (k < best) f.close() }
    this.shown = best
    return frame
  }

  close() {
    clearTimeout(this.soon)
    this.empty()
    const d = this.decoder
    this.decoder = undefined
    this.asked.clear()
    if (d && d.state !== 'closed') d.close()
  }
}
