import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { found, hurts, minutesOf, missingOf, notHurt, placeOf, plan, quiet, setLevel, settle, stalled, stiffer, takeOut, without, type Plan, type Question } from '@/engine/plan'
import { begin as clockOf } from '@/engine/run'
import { single } from '@/engine/single'
import { type Live, readLive, saveLive } from '@/engine/live'
import { copied, countLeft, dayOf, end, type Ended, isDone, near, type Now, resume, sank, say, sits, type Small, smallQuestion, start, stop, takeBack, tell, unasked, chosen, unchosen } from '@/engine/session'
import { repaced } from '@/engine/ready'
import { photoDone, photoNow, photoOff } from '@/engine/photo'
import { exportText, getState, keepData, parse, update, useStore } from '@/engine/store'
import type { Goal, Kit, Low, Need, Pace, Pain, Part, Place, SoundMode, Spot, State } from '@/engine/types'
import { dayKey } from '@/lib/day'
import { setSound, sleepSound, wakeSound } from '@/lib/sound'
import { hush, setBrief, setVoice, wakeVoice } from '@/lib/voice'
import { albumEmpty } from '@/lib/album'
import { fetchFilms } from '@/lib/films'
import { warmUp } from '@/lib/offline'
import { mayUpdate } from '@/lib/update'
import { wear } from '@/stage/women'
import { restNoted, restUndone } from './journal'

/* Everything the app knows and everything one can do in it, without a word about how it looks. */

export type Screen = 'today' | 'play' | 'done'

export interface Flex {
  state: State
  now: Date
  today: string
  plan: Plan
  short: Plan
  place: Place
  /** trained today already */
  done: boolean
  /** what has to be there today when nothing is missing, and what of it is missing */
  needs: Need[]
  missing: Need[]
  screen: Screen
  /** the how manieth time a session is on the screen: left and taken up again at once, it is a new page and not the one that still fades */
  turn: number
  /** the session on the screen, or one that was left in the middle and can go on */
  live: Live | null
  ended: Ended | null
  /** one stretch on its own: it counts for nothing and leaves no trace */
  solo: Live | null
  /** one small question after the session, if there is one */
  small?: Small
  /** the few lines before the very first session are due */
  intro: boolean
  start: (short: boolean) => void
  /** this one, right now, on its own */
  alone: (id: string) => void
  leaveAlone: (n: Now) => void
  /** "Shall I speak?" was answered: now the first session begins */
  introduced: (speak: boolean) => void
  leaveIntro: () => void
  goOn: () => void
  drop: () => void
  setPlace: (p: Place) => void
  /** just up, or not any more: only for today, or for every morning */
  early: (yes: boolean, always?: boolean) => void
  /** it is not here today, or it is after all */
  notHere: (n: Need, gone?: boolean) => void
  sore: (yes: boolean, where?: Part[]) => void
  hurts: (spot: Spot, kind: Pain) => void
  /** that was a slip: as if nothing had been said */
  notHurt: (spot: Spot) => void
  quiet: (yes: boolean, spot?: Spot) => void
  /** sitting does not hurt */
  sits: () => void
  stalled: (what: NonNullable<State['stall']>['what']) => void
  /** which front split is clearly higher; without a side both are the same */
  stiffer: (side?: 0 | 1) => void
  copied: () => void
  /** a photo for this goal: in the next hold that fits, or not in the next weeks */
  photo: (g: Goal, when: 'now' | 'later' | 'off') => void
  /** in the player: keep where we are */
  keep: (n: Now) => void
  /** in the player: over, or left with the cross */
  finish: (n: Now) => void
  leave: (n: Now) => void
  /** a yes of today becomes a "not yet" */
  takeBack: (track: string) => void
  /** how low the split of today got; `turned`: with hips that were not square */
  sank: (low: Low, turned?: boolean) => void
  /** how close the mouth got to the pelvis */
  near: (reach: Low) => void
  /** the answer to a question about the next step */
  say: (q: Question, yes: boolean) => void
  /** a photo of the session was written only after its end */
  late: (f: (s: State) => State) => void
  /** `read`: a line that is said only once was on the page */
  close: (read?: string) => void
  /** `was`: what the ladder was before, to take a step back exactly */
  choose: (track: string, lv: number, was?: State['tracks'][string]) => void
  takeOut: (track: string) => void
  setSound: (on: boolean) => void
  /** own music goes on under it */
  setMusic: (yes: boolean) => void
  setVoice: (on: boolean) => void
  /** everything quiet at once, and back to how it was */
  mute: (yes: boolean) => void
  /** how it looks, how a session is shown, what stands on the first page, and how much is said: nothing the program knows of */
  set: (x: Partial<Pick<State, 'theme' | 'colour' | 'wall' | 'view' | 'card' | 'brief' | 'who'>>) => void
  setLinen: (yes: boolean) => void
  setPace: (p: Pace | undefined) => void
  setKit: (k: Kit, on: boolean) => void
  load: (text: string) => boolean
}

/** A session carries the state it began with: what was switched on or off meanwhile stays as it is, and so does the list of the steps, which only the store keeps. */
const MINE = ['steps', 'sound', 'voice', 'was', 'music', 'theme', 'colour', 'wall', 'view', 'card', 'brief', 'linen', 'who'] as const
const heardNow = (next: State) => update((s) => ({ ...next, ...Object.fromEntries(MINE.map((k) => [k, s[k]])) }))
/** What one step changed is as it was before it; what came after it stays. */
const undo = (now: State, was: State, then: State): State => {
  const back = { ...now } as Record<string, unknown>, [a, b, c] = [was, then, now] as unknown as Record<string, unknown>[]
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (a[k] !== b[k] && c[k] === b[k]) { if (a[k] === undefined) delete back[k]; else back[k] = a[k] }
  return back as unknown as State
}
/** The page at the end goes away by itself when nobody has looked at it for so long. */
const STALE = 5 * 60_000

export function useFlex(ready: boolean, calm: boolean): Flex {
  const state = useStore()
  // before anything asks for a picture of her
  wear(state.who)
  const [now, setNow] = useState(() => new Date())
  const [screen, setScreen] = useState<Screen>('today')
  const [live, setLive] = useState<Live | null>(() => readLive())
  const [ended, setEnded] = useState<Ended | null>(null)
  const [solo, setSolo] = useState<Live | null>(null)
  const [turn, setTurn] = useState(0)
  const [intro, setIntro] = useState<null | { short: boolean }>(null)

  const today = dayKey(now)
  const full = useMemo(() => plan(state, now), [state, now])
  const short = useMemo(() => plan(state, now, true), [state, now])
  const small = useMemo(() => smallQuestion(state, today), [state, today])
  const missing = missingOf(state, today)
  const needs = useMemo(() => (missingOf(state, today).length ? plan({ ...state, missing: undefined }, now).needs : full.needs), [state, now, today, full])
  const place = placeOf(state, today)
  // a session in bed stays one after four in the morning, when the bed of yesterday counts no more
  const quietly = (live?.plan.place ?? place) === 'bed'

  // in bed the sounds follow the silent switch of the phone
  useEffect(() => { setSound(state.sound, quietly, !!state.music) }, [state.sound, state.music, quietly])
  useEffect(() => { setVoice(!!state.voice) }, [state.voice])
  useEffect(() => { setBrief(!!state.brief) }, [state.brief])
  useEffect(() => { mayUpdate(screen === 'today' && calm && !intro && !solo) }, [screen, calm, intro, solo])
  useEffect(() => { if (ready && screen === 'today') { warmUp(state); fetchFilms(state) } }, [ready, screen, state, now])

  // every minute, and whenever the app comes back to the front
  useEffect(() => {
    let seen = Date.now()
    const look = () => {
      const away = Date.now() - seen
      seen = Date.now()
      if (document.visibilityState !== 'visible') return
      if (away > STALE) setScreen((x) => (x === 'done' ? 'today' : x))
      if (countLeft()) { setLive(null); setScreen('today') }
      setNow(new Date())
    }
    document.addEventListener('visibilitychange', look)
    const id = setInterval(look, 60_000)
    return () => { document.removeEventListener('visibilitychange', look); clearInterval(id) }
  }, [])

  // so much hurts that there is nothing to train: such a day breaks no row of days
  useEffect(() => { if (restNoted(state, today) !== state) update((s) => restNoted(s, today)) }, [state, today])

  /** what a session gave last, and what the store made of it */
  const wrote = useRef<[State, State]>(undefined)

  const begin = useCallback((isShort: boolean, from: State) => {
    const x = start(from, new Date(), isShort)
    if (x.live.run.over) return
    update(() => x.state)
    setLive(x.live)
    saveLive(x.live)
    setTurn((n) => n + 1)
    setScreen('play')
  }, [])

  /** The session that waited before something was said about the body, and what was made of it. Whatever is said next is said about that one: a wrong tap leaves no trace. */
  const waited = useRef<{ live: Live; made: Live | null; /** nothing was left of it, so it ended: the store without that end, and with it */ was?: State; then?: State }>(undefined)
  /** Said outside of a session: the one that waits there goes on without it, and its list shows that at once. */
  const told = (say: (s: State) => State) => {
    if (screen === 'play') { update(say); return }
    const w = waited.current, ended = !live && w?.was && w.then?.log === state.log && dayKey(new Date(w.live.start)) === dayKey(new Date())
    const from = w && live && w.made === live ? w.live : ended ? w.live : live
    const s = say(ended ? undo(state, w.was!, w.then!) : state), l = from && resume({ state: s, live: from }, from.at, dayKey(new Date()))
    if (from && l?.run.over) {
      const then = stop({ state: s, live: from })
      waited.current = { live: from, made: null, was: s, then }
      saveLive(null)
      setLive(null)
      update(() => then)
      return
    }
    waited.current = from && l ? { live: from, made: l } : undefined
    if (l) { setLive(l); saveLive(l) }
    update(() => s)
  }

  /** Something else changes about the session that waits, and about what it was before something was said about the body. */
  const both = (f: (l: Live) => Live) => {
    const w = waited.current
    if (!live) { if (w) waited.current = { ...w, live: f(w.live) }; return }
    const l = f(live)
    if (w?.made === live) waited.current = { live: f(w.live), made: l }
    setLive(l)
    saveLive(l)
  }

  const over = (n: Now) => {
    const e = end(n)
    sleepSound(n.live.run.over ? 5500 : 200)
    saveLive(null)
    setLive(null)
    heardNow(e.state)
    if (!e.saved) { setScreen('today'); return }
    setEnded(e)
    setScreen('done')
  }

  return {
    state, now, today, plan: full, short, place, needs, missing, screen, turn, live, ended, solo, small, intro: !!intro,
    done: isDone(state, today) && !live,
    start: (isShort) => {
      wakeSound()
      wakeVoice()
      keepData()
      if (!state.told.includes('intro')) { setIntro({ short: isShort }); return }
      begin(isShort, state)
    },
    alone: (id) => {
      wakeSound()
      wakeVoice()
      const items = single(id, state.pace), t = Date.now()
      setSolo({ plan: { ...full, items, asks: [], minutes: minutesOf(items) }, run: clockOf(items), start: t, at: t, alone: true })
    },
    leaveAlone: (n) => {
      sleepSound(n.live.run.over ? 5500 : 200)
      if (!n.live.run.over) hush()
      setSolo(null)
    },
    introduced: (speak) => {
      // sounds only, although they were switched off before: then they are wanted
      const mute = !speak && state.sound === 'off', s = { ...tell(state, 'intro'), voice: speak, ...(mute ? { sound: (state.music ? 'music' : 'on') as SoundMode } : {}) }
      if (mute) setSound(s.sound, quietly, !!state.music)
      setVoice(speak)
      wakeSound()
      wakeVoice()
      setIntro(null)
      begin(intro?.short ?? false, s)
    },
    leaveIntro: () => setIntro(null),
    goOn: () => {
      wakeSound()
      wakeVoice()
      const l = live && resume({ state, live })
      if (l?.run.over) { over({ state, live: l }); return }
      setLive(l)
      setTurn((n) => n + 1)
      setScreen('play')
    },
    // what was done before it counts, like after a long break
    drop: () => {
      if (!live) return
      const s = stop({ state, live })
      saveLive(null)
      setLive(null)
      heardNow(s)
    },
    setPlace: (p) => update((s) => ({ ...s, bed: p === 'bed' ? today : undefined, place: p === 'bed' ? s.place : p })),
    // "just got up" is said for today: whoever is always up for an hour stays that
    early: (yes, always) => update((s) => (always ? { ...tell(s, 'up'), up: yes ? undefined : 'always', woke: undefined } : s.up === 'always' ? { ...s, woke: yes ? today : undefined } : { ...s, up: yes ? undefined : today })),
    notHere: (n, gone = true) => told((s) => (gone ? without(s, n, today) : found(s, n, today))),
    sore: (yes, where) => told((s) => ({ ...s, sore: yes ? today : undefined, soreAt: yes && where?.length ? where : undefined })),
    hurts: (spot, kind) => told((s) => hurts(s, spot, today, kind)),
    notHurt: (spot) => told((s) => restUndone(notHurt(s, spot), today)),
    quiet: (yes, spot) => told((s) => quiet(s, yes, today, spot)),
    sits: () => update(sits),
    stalled: (what) => { if (small?.kind === 'stall') update((s) => stalled(s, small.track, what, today)) },
    stiffer: (side) => update((s) => stiffer(s, side, today)),
    copied: () => update((s) => copied(s, today)),
    photo: (g, when) => update((s) => (when === 'now' ? photoNow(s, g) : when === 'off' ? photoOff(s, g) : photoDone(s, g, today))),
    keep: (n) => {
      if (!readLive()) return // already counted: the player that fades out must not write it back
      // the same one comes every few seconds: it is written once, and again only when somebody else has written since
      const [gave, made] = wrote.current ?? [], has = getState()
      if (n.state !== has && !(n.state === gave && has === made)) { heardNow(n.state); wrote.current = [n.state, getState()] }
      saveLive({ ...n.live, at: Date.now() })
    },
    finish: over,
    // the way back stays open for a while
    leave: (n) => {
      sleepSound()
      hush()
      const l = { ...n.live, at: Date.now() }
      const begun = Object.keys(l.run.work).length > 0 || l.run.t > 5 || l.run.n > 0
      heardNow(n.state)
      saveLive(begun ? l : null)
      setLive(begun ? l : null)
      setScreen('today')
    },
    takeBack: (track) => {
      if (!ended) return
      const e = takeBack(ended, track, dayOf(ended))
      heardNow(e.state)
      setEnded(e)
    },
    sank: (low, turned) => {
      if (!ended) return
      const e = sank(ended, low, dayOf(ended), turned)
      heardNow(e.state)
      setEnded(e)
    },
    near: (reach) => {
      if (!ended) return
      const e = near(ended, reach, dayOf(ended))
      heardNow(e.state)
      setEnded(e)
    },
    say: (q, yes) => {
      if (!ended) return
      const e = say(ended, q, yes, dayOf(ended))
      heardNow(e.state)
      setEnded(e)
    },
    late: (f) => { update(f); setEnded((e) => e && { ...e, before: f(e.before), state: f(e.state) }) },
    close: (read) => { if (read) update((s) => tell(s, read)); setNow(new Date()); setScreen('today') },
    // the session that waits knows nothing of it: it does not ask about the step that was there before
    choose: (track, lv, was) => { both((l) => (was ? unchosen : chosen)(l, track)); update((s) => (was ? { ...s, tracks: { ...s.tracks, [track]: was } } : setLevel(settle(s, today), track, lv, today))) },
    takeOut: (track) => { both((l) => unasked(l, track)); update((s) => takeOut(s, track)) },
    setSound: (on) => { const m: SoundMode = !on ? 'off' : state.music ? 'music' : 'on'; update((s) => ({ ...s, sound: m, was: undefined })); setSound(m, quietly, !!state.music); if (on) wakeSound() },
    setMusic: (yes) => { const m: SoundMode = state.sound === 'off' ? 'off' : yes ? 'music' : 'on'; update((s) => ({ ...s, sound: m, music: yes || undefined })); setSound(m, quietly, yes); wakeSound() },
    setVoice: (on) => { update((s) => ({ ...s, voice: on, was: undefined })); setVoice(on); if (on) wakeVoice() },
    mute: (yes) => {
      // what was on before is kept with the progress: it comes back after the app was closed, too
      const was = state.was, sound: SoundMode = yes ? 'off' : was && (was.voice || was.sound !== 'off') ? was.sound : state.music ? 'music' : 'on', voice = !yes && !!was?.voice
      update((s) => ({ ...s, sound, voice, was: yes ? { sound: s.sound, voice: !!s.voice } : undefined }))
      setSound(sound, quietly, !!state.music)
      setVoice(voice)
      if (!yes) { wakeSound(); wakeVoice() }
    },
    set: (x) => update((s) => ({ ...s, ...x })),
    setLinen: (linen) => update((s) => ({ ...s, linen: linen || undefined })),
    setPace: (pace) => { both((l) => { const items = repaced(l.run.items, l.run.n, state.pace, pace); return { ...l, plan: { ...l.plan, items }, run: { ...l.run, items } } }); update((s) => ({ ...s, pace })) },
    // what is here, today and until one says otherwise
    setKit: (k, on) => update((s) => { const had = s.place === 'home' ? s.kit.filter((x) => x !== k) : [], kit = on ? [...had, k] : had; return { ...s, kit, way: on ? {} : s.way, place: kit.length ? 'home' : 'anywhere' } }),
    load: (text) => {
      const s = parse(text)
      if (!s) return false
      // a session that was left belongs to the progress that goes
      saveLive(null)
      setLive(null)
      // without a network she who stands in the file may never have been on this phone
      update((now) => (navigator.onLine === false ? { ...s, who: now.who } : s), true)
      // the photos are not in the file: on a new phone the first ones are offered again
      if (s.photo) void albumEmpty().then((none) => { if (none) update((x) => ({ ...x, photo: undefined, photoWas: undefined })) })
      return true
    },
  }
}

/** The progress as a file: into the Files app, a mail, wherever. */
export async function shareCopy(): Promise<boolean> {
  const file = new File([exportText()], 'flex.json', { type: 'application/json' })
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return true } catch { return false }
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(file)
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  return true
}
