/* Says what to do out loud, if that is turned on: recorded sentences, one after the other, always the same woman. A sentence that has no
   recording, or cannot be fetched, is only read: the voice of the phone never steps in for her. */
import { beatNow, pressLeft, type Run } from '@/engine/run'
import { firstPress, HALF, PULLS, spoken, STILL, STRENGTH, timesOf, tipOf, viewOf } from '@/engine/view'
import { recorded, sentences, silent } from './clips'
import { setTalk, speaker, wakeSound } from './sound'

let on = false
/** only what one has to know: what to do, when, and what to watch out for */
let brief = false
/** counts the lines: a new one silences the one before, also while that is still being fetched */
let line = 0
let playing: AudioBufferSourceNode[] = []
/** a breath between two sentences, in seconds */
const BREATH = 0.28

export function setVoice(yes: boolean) {
  on = yes
  setTalk(yes)
  if (!yes) hush()
}

export const setBrief = (yes: boolean) => { brief = yes }

/** Call from a tap: the first word must follow one. */
export function wakeVoice() {
  if (on) wakeSound()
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
}

/** On a weak signal one more try, then without it. */
const fetched = (ctx: AudioContext, url: string) => clip(ctx, url).catch(() => clip(ctx, url)).catch(() => null)

export function say(text: string) {
  if (!on || !text) return
  silence()
  const mine = line, urls = sentences(text).flatMap((x) => (silent(x) ? [] : recorded(x) ?? []))
  if (!urls.length) return
  void (async () => {
    const to = await speaker()
    if (mine !== line || !to) return
    const { ctx, level, after } = to, all = (await Promise.all(urls.map((u) => fetched(ctx, u)))).filter((b) => b !== null)
    if (mine !== line || ctx.state !== 'running') return
    const loud = ctx.createGain()
    loud.gain.value = level
    loud.connect(ctx.destination)
    let at = ctx.currentTime + after()
    playing = all.map((b) => {
      const s = ctx.createBufferSource()
      s.buffer = b
      s.connect(loud)
      s.start(at)
      at += b.duration + BREATH
      return s
    })
  })().catch(() => { /* no sound just now: it stands on the page, too */ })
}

export const hush = silence

const sentence = (...parts: (string | undefined)[]) => parts.filter(Boolean).map((p) => p!.replace(/[.?!]?$/, (x) => x || '.')).join(' ')

/** Back into the position after a pause: which side, and what to do. */
export const returns = (r: Run) => sentence(viewOf(r).side, r.items[r.n].ex.how)

/** What there is to say when the clock went from `before` to `now`. `sessions`: trained so far, the first ones are gentler and hear a little more. */
export function news(before: Run | null, now: Run, sessions = 99, few = brief): string {
  if (now.over) return 'Done.'
  if (now.phase === 'ask') return before?.phase === 'ask' ? '' : 'One question.'
  const v = viewOf(now, sessions), item = now.items[now.n]
  const was = before && now.n === before.n && before.phase !== 'ask' ? viewOf(before, sessions) : undefined
  if (v.doing === 'out') return was ? '' : sentence(v.line)
  if (!was || was.doing === 'out') {
    // first what to do, then the warning wherever one stands there: it comes once for each stretch, and from the mat the small line cannot be read
    // this hold once more: one is on that side already
    if (now.clear && v.turns) return sentence(v.side, v.line, v.note)
    return v.again ? sentence(v.again, v.side, v.line === item.ex.how ? undefined : v.line, v.note) : sentence(v.name, v.side, v.line, v.feet, v.note)
  }
  // somebody is there now: the warning was said, what to do was not
  if (now.phase !== 'work') return was.waits && !v.waits ? sentence(v.line) : ''
  // nobody looks at the phone when the hold begins
  if (before!.phase !== 'work') return sentence(v.line)
  // "Half way" is the first to go: with few words, and where it would cut off how strong it should pull
  const beat = beatNow(now), said = timesOf(item).find((x) => before!.t < x.at && now.t >= x.at)?.text, pull = !!item.move && now.t < item.move + 8 && spoken(now.items, now.n, sessions), time = said === HALF && (few || pull) ? undefined : said
  // it goes on in the middle of a press: what to press was said before the pause
  if (before!.lead > 0 && !now.lead && beat && (pressLeft(now) ?? 0) >= 4) return sentence(beat.text)
  if (beat && beat !== beatNow(before!)) return few && beat.sound === 'deeper' ? sentence(time) : sentence(beat.text, beat.sound === 'press' && firstPress(now.items, now.n, beat.at) ? STRENGTH : time)
  if (time) return sentence(time)
  const tip = tipOf(now.items, now.n, sessions)
  if (!few && tip && before!.t < tip.at && now.t >= tip.at) return sentence(tip.text)
  if (v.line === was.line) return ''
  if (v.line.startsWith(STILL)) return sentence(v.line)
  // how strong and where: once for each stretch, where it pulls only while it is new, and never when the next word would cut it off
  return !few && spoken(now.items, now.n, sessions) && (v.line === item.ex.feel || PULLS.includes(v.line)) && !item.beats.some((b) => b.at > now.t && b.at < now.t + 4) ? sentence(v.line) : ''
}
