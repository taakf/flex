import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { shareCopy, type Flex } from '@/app/useFlex'
import { capital, QUIET, restOf, small as lower, standOf } from '@/app/words'
import { depths, depthSaid, reaches, type Depth as Reading } from '@/engine/depth'
import { EX } from '@/engine/exercises'
import type { Goal, Low as Depth, State } from '@/engine/types'
import { exerciseOf, pains, rungOf, trains, type Question as Q } from '@/engine/plan'
import { unsaved } from '@/engine/store'
import { onceLine, sank, type Ended, type Small } from '@/engine/session'
import { answerText, asking, stepName } from '@/engine/view'
import { cn } from 'cn'
import { Cap, Main, Round, Word } from '@/ui/bits'
import { DepthLine } from '@/ui/Depth'
import { fresh, SOFT } from '@/ui/ease'
import { Close } from '@/ui/icons'
import { pictureOf } from '@/ui/photos'
import { Awake, Low, Question, Top } from '@/ui/Question'
import { useScene } from '@/ui/Room'
import { useSize } from '@/ui/size'

/* The end. The light in the muscle flares up once and goes out, and the room is as bright as it gets: the half circle is whole, the sun is up behind her.
   It stays until somebody taps. At most two questions wait behind a button, each with one tap; after the last answer it goes home by itself. */

/** What still fits under the pelvis, and how high that stands above the floor, in points. */
const HOW: [Depth, string, number][] = [['higher', 'Higher', 68], ['forearm', 'Forearm', 56], ['handfist', 'Hand + fist', 40], ['hand', 'Hand', 27], ['fist', 'Fist', 16], ['fingers', '3 fingers', 8], ['flat', 'Flat', 2]]
/** The same between the mouth and the pelvis. */
const NEAR = HOW.map(([id, text, high]): typeof HOW[number] => [id, id === 'higher' ? 'More' : id === 'flat' ? 'Touch' : text, high])
const UNDER: Record<string, string> = { front: 'Your stiffer side, hips square: what still fits under your pelvis?', middle: 'What still fits under your pelvis?' }
const SPLIT: Record<string, string> = { front: 'front split', middle: 'middle split' }

type What = NonNullable<NonNullable<State['stall']>['what']>
/** What stops a split that has stood still for eight weeks. */
const STOPS: Record<string, [What, string][]> = {
  front: [['front', 'The hip of my back leg'], ['back', 'The thigh of my front leg'], ['pinch', 'A pinch in the hip'], ['unsure', 'I can’t tell']],
  // bone on bone stops hard; turned a little, the leg gets past it
  middle: [['inner', 'My inner thighs'], ['pinch', 'A pinch or a hard stop'], ['unsure', 'I can’t tell']],
}
const LEGS = 'your legs hold you in the last 20 seconds of one round', MORE = `For four weeks: one more stretch for it, and ${LEGS}.`
const HELP: Record<What, string> = { front: MORE, back: MORE, inner: MORE, pinch: 'Stay a little higher, just before it pinches.', unsure: `For four weeks ${LEGS}.` }
const MOREFOR = 'It goes first now. For four weeks it gets 45 seconds more.'
const helpFor = (track: string, w: What) => (track === 'middle' && w === 'pinch' ? 'Stay a little higher, turn your knees up a little.' : HELP[w])

type Card = { kind: 'done' } | { kind: 'ask'; q: Q } | { kind: 'step'; track: string } | { kind: 'reach' } | { kind: 'small'; small: Small } | { kind: 'stops'; track: string }

/** One after the other. */
const card = { initial: { opacity: 0 }, animate: { opacity: 1, transition: { duration: 0.3, delay: 0.14, ease: SOFT } }, exit: { opacity: 0, transition: { duration: 0.12 } } }

export function Done({ flex, onClose, onPhoto }: { flex: Flex; onClose: (read?: string) => void; onPhoto: (g: Goal) => void }) {
  const s = useSize(), { state } = flex
  // what there is to ask is settled when the page comes up: every answer changes the state
  const [{ ended, hint, small }] = useState(() => {
    const e = flex.ended!, x = flex.small
    return { ended: e, hint: e.asks.length || e.hero || e.reach || x ? undefined : onceLine(e.state), /* on the day of the reach only what is about pain comes on top of it: the rest is there tomorrow, too */ small: e.asks.length < 2 && (!e.reach || x?.kind === 'quiet' || x?.kind === 'sit') ? x : undefined }
  })
  /** Everything that comes after the first page; `step`: the split went on by itself. */
  const cardsOf = (e: Ended, step?: string): Card[] => [{ kind: 'done' }, ...(step ? [{ kind: 'step', track: step } as Card] : []), ...e.asks.map((q): Card => ({ kind: 'ask', q })), ...(ended.reach ? [{ kind: 'reach' } as Card] : []), ...(small ? [{ kind: 'small', small } as Card] : [])]
  const [cards, setCards] = useState(() => cardsOf(ended))
  const [at, setAt] = useState(0), [flare, setFlare] = useState(true), n = Math.min(at, cards.length - 1), c = cards[n]
  const more = (x: Card) => setCards((l) => [...l.slice(0, n + 1), x, ...l.slice(n + 1)])
  /** How low it got is said: what it has answered is not asked any more, and a new step shows itself. */
  const sink = (low: Depth, turned: boolean) => {
    const { hero } = ended, e = sank(ended, low, flex.today, turned), up = !!hero && rungOf(e.state, hero) > rungOf(ended.before, hero)
    flex.sank(low, turned)
    setCards(cardsOf(e, up ? hero : undefined))
    // in a front split there is one more thing one may say about it: time to find that
    next(turned ? 5 : hero === 'front' ? 4.2 : depths(e.state, hero!).length > 1 ? 3.4 : 2)
  }

  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const next = (seconds = 1.8) => { clearTimeout(timer.current); timer.current = setTimeout(() => setAt(n + 1), seconds * 1000) }
  // after the last one it goes home by itself
  const over = at >= cards.length
  useEffect(() => { if (over) onClose(hint?.id) }, [over]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const t = setTimeout(() => setFlare(false), 1300)
    return () => { clearTimeout(t); clearTimeout(timer.current) }
  }, [])

  // the picture of what was done: the split of the day as it stood on its ladder
  const last = ended.before.log.at(-1), bed = !!last?.bed, main = last?.s === 'B' ? 'middle' : 'front', was = exerciseOf(ended.before, main)
  const about = c.kind === 'ask' ? c.q.track : c.kind === 'stops' || c.kind === 'step' ? c.track : c.kind === 'small' && c.small.kind === 'stall' ? c.small.track : undefined
  const moved = !!about && (c.kind === 'ask' || c.kind === 'step') && rungOf(state, about) > rungOf(ended.before, about)
  const her = c.kind === 'reach' ? EX.roundsit : c.kind === 'ask' && !moved ? asking(ended.before, c.q).ex : about ? exerciseOf(state, about) : was
  // most of it was left out: the half circle is lit as far as it went, and the page does not say that it is done
  const lit = ended.share ?? 1, part = ended.share !== undefined
  useScene(flare ? { stay: true, flash: true, high: true, poster: true, ring: lit, sun: lit, bed } : { id: pictureOf(her.id, bed), high: true, poster: true, ring: lit, sun: lit, bed })
  // a new step stays until one has seen it
  useEffect(() => { if (moved) clearTimeout(timer.current) }, [moved])
  const last1 = n === cards.length - 1

  const all = ended.minutes
  return (
    <div className="absolute inset-0" data-screen="done" data-card={c.kind}>
      <AnimatePresence mode="wait">
        <motion.div key={n} className="absolute inset-0" {...card} initial={n ? card.initial : false}><Awake>
          {c.kind === 'done' ? (
            <>
              <Top>
                {/* a small phone on its side has room for one of the two */}
                <h1 className={s.land && s.H < 350 ? 't28' : 't64'}>{part ? `${all} min` : 'Done'}</h1>
                {s.land && s.H < 350 && ended.hero && !unsaved() ? null : unsaved() ? <p className="t22 mt-3">Not saved. Is the storage of your phone full?</p> : part ? <p className="t22 mt-3">Today’s session is still open.</p> : <><p className="t22 mt-3">{all} {all > 1 ? 'minutes' : 'minute'}</p><p className="t22 text-ink2">{trains(ended.before, main) ? `${capital(SPLIT[main])}, ${lower(standOf(ended.before, main, true))}` : `Tomorrow: ${ended.next.title.toLowerCase()}`}</p></>}
              </Top>
              <Low>
                <Late>
                  {ended.hero ? <HowLow flex={flex} hero={ended.hero} onPick={sink} /> : <>
                    {hint && <p className="mb-5 text-balance text-ink2">{hint.say}</p>}
                    <Main data-do={cards.length > 1 ? 'questions' : 'close'} onClick={() => (cards.length > 1 ? setAt(1) : onClose(hint?.id))}>{cards.length > 1 ? 'Continue' : 'Close'}</Main>
                  </>}
                </Late>
              </Low>
            </>
          ) : c.kind === 'step' ? <NewStep flex={flex} track={c.track} moved={moved} then={last1 ? 'Close' : 'Continue'} onNext={() => setAt(n + 1)} onUndo={() => { flex.takeBack(c.track); next(0.9) }} />
            : c.kind === 'ask' ? <Step flex={flex} before={ended.before} q={c.q} moved={moved} then={last1 ? 'Close' : 'Continue'} onNext={() => setAt(n + 1)} onSay={(yes) => { flex.say(c.q, yes); next(yes ? 2.6 : 1.5) }} onUndo={() => { flex.takeBack(c.q.track); next(0.9) }} />
            : c.kind === 'reach' ? <Reach flex={flex} onPick={(low) => { flex.near(low); next(reaches(ended.before).length ? 3.4 : 2.2) }} />
            : c.kind === 'small' && c.small.kind === 'side' ? <Behind onPick={(side) => { flex.stiffer(side); next(side === undefined ? 1.8 : 3) }} />
            : c.kind === 'small' ? <Little flex={flex} small={c.small} onPhoto={onPhoto} onSaid={(track, seconds = 1) => { if (track) more({ kind: 'stops', track }); next(track ? 0.4 : seconds) }} />
              : <Stops track={c.track} onPick={(w) => { flex.stalled(w); next(3) }} />}
        </Awake></motion.div>
      </AnimatePresence>
      {(ended.hero || cards.length > 1) && <Round label="Close" data-do="cross" className="absolute" style={{ right: s.W - s.bx - s.bw + 24, top: s.st + 1 }} onClick={() => onClose(hint?.id)}><Close /></Round>}
    </div>
  )
}

/** After one stretch on its own: the light flares up, one word, and back to its page. */
export function Just({ onClose }: { onClose: () => void }) {
  useScene({ stay: true, flash: true, high: true, poster: true, ring: 1, sun: 1 })
  useEffect(() => { const t = setTimeout(onClose, 3000); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return <button type="button" className="absolute inset-0" data-screen="just" onClick={onClose}><Top><h1 className="t64">Done</h1></Top></button>
}

/** After the light has gone out. */
const Late = ({ children }: { children: ReactNode }) => <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3, delay: 1.5, ease: SOFT }}>{children}</motion.div>

/** Six heights that stand on one floor, as far apart as they are. After the tap the day falls to its place on the way there. */
function Heights({ of, low, all, today, reach, h = 118, onPick }: { of: typeof HOW; low?: Depth; /** every reading, with the one just made */ all: Reading[]; today: string; reach?: boolean; h?: number; onPick: (l: Depth) => void }) {
  const s = useSize()
  return (
    <AnimatePresence mode="wait" initial={false}>
      {low && all.length > 1 ? <motion.div key="line" className="mt-3" {...fresh(0.3, 0.3)}><DepthLine all={all} today={today} w={s.bw - 48} h={h} reach={reach} drop /></motion.div>
        : <motion.div key="heights" className="mt-2 flex gap-[3px]" {...fresh(0)}>{of.map(([id, text, high]) => (
          <button key={id} type="button" data-low={id} aria-label={text} aria-pressed={low === id} disabled={!!low} className="press flex min-w-0 flex-1 flex-col justify-end" onClick={() => onPick(id)}>
            <i className="block rounded-t-[7px] transition-colors duration-200" style={{ height: high, background: low === id ? 'var(--acc)' : 'var(--fill2)', ...(id === 'higher' ? { maskImage: 'linear-gradient(transparent, #000 70%)', WebkitMaskImage: 'linear-gradient(transparent, #000 70%)' } : {}) }} />
            <i className="block h-[1.5px] bg-ink2" style={{ marginInline: -2 }} />
            <span className={cn('-mx-2 mt-1.5 block h-[30px] text-center leading-[15px] font-semibold tracking-tight whitespace-pre', low && low !== id && 'text-ink3')} style={{ fontSize: Math.min(13, (s.bw - 48) / 26) }}>{text.replace(/ (?=\+|fingers)/, '\n')}</span>
          </button>
        ))}</motion.div>}
    </AnimatePresence>
  )
}

/** "How low did you get?" In a front split turned hips make it look lower than it is: one tap says so, and then the day does not count for the line. */
function HowLow({ flex, hero, onPick }: { flex: Flex; hero: string; onPick: (l: Depth, turned: boolean) => void }) {
  const [low, setLow] = useState<Depth>(), [turned, setTurned] = useState(false), all = low ? depths(flex.state, hero) : [], front = hero === 'front'
  const say = (l: Depth, t: boolean) => { setLow(l); setTurned(t); onPick(l, t) }
  return (
    <>
      <AnimatePresence mode="wait" initial={false}><motion.div key={low ? `said${turned}` : 'ask'} aria-live="polite" {...fresh(0.02, 0.24)}>{low && all.length ? <><p className="t22">{depthSaid(all)}</p>{front && <Word data-do="turned" className="-mb-2 text-ink2" onClick={() => say(low, !turned)}>{turned ? 'No, my hips were square' : 'My hips were turned'}</Word>}</> : <><h2 className="t22">How low did you get?</h2><p className="text-pretty text-ink2">{UNDER[hero]}</p></>}</motion.div></AnimatePresence>
      <Heights of={HOW} low={low} all={all} today={flex.today} h={front ? 108 : 118} onPick={(l) => say(l, false)} />
    </>
  )
}

/** "How close did you get?" Once a week: it changes no step, it only draws the way there. */
function Reach({ flex, onPick }: { flex: Flex; onPick: (l: Depth) => void }) {
  const [low, setLow] = useState<Depth>(), all = low ? reaches(flex.state) : []
  return (
    <>
      <Top bar><AnimatePresence mode="wait" initial={false}><motion.div key={low ? 'said' : 'ask'} aria-live="polite" {...fresh(0.02, 0.24)}><h2 className="t28">{low && all.length ? depthSaid(all, true) : 'How close did you get?'}</h2>{!low && <p className="mt-1 text-pretty text-ink2">What still fits between your mouth and your pelvis?</p>}</motion.div></AnimatePresence></Top>
      <Low><Heights of={NEAR} low={low} all={all} today={flex.today} reach onPick={(l) => { setLow(l); onPick(l) }} /></Low>
    </>
  )
}

/** She takes the new position, and its name is the title. */
function NewStep({ flex, track, moved, then, onNext, onUndo }: { flex: Flex; track: string; moved: boolean; then: string; onNext: () => void; onUndo: () => void }) {
  return <>
    <Top bar>
      <p className="text-ink2">{moved ? 'New step' : 'It stays'}</p>
      <h2 className="t44 mt-1" data-moved={track}>{capital(stepName(track, exerciseOf(flex.state, track)))}</h2>
      {moved && <Word data-do="takeback" className="mt-1 min-w-12 text-left text-ink2" onClick={onUndo}>Undo</Word>}
    </Top>
    <Awake time={0.9}><Low><Main data-do="next" onClick={onNext}>{then}</Main></Low></Awake>
  </>
}

/** The question about the next step; with a yes she takes the new position, and its name is the title. */
function Step({ flex, before, q, moved, then, onNext, onSay, onUndo }: { flex: Flex; before: State; q: Q; moved: boolean; then: string; onNext: () => void; onSay: (yes: boolean) => void; onUndo: () => void }) {
  const [said, setSaid] = useState<boolean>(), a = asking(before, q)
  return <AnimatePresence mode="wait" initial={false}><motion.div key={moved ? 'new' : 'ask'} className="absolute inset-0" {...fresh(0.1)}>{moved ? <NewStep flex={flex} track={q.track} moved then={then} onNext={onNext} onUndo={() => { setSaid(false); onUndo() }} /> : <Question bar {...a} reply={said === undefined ? undefined : answerText(q, said)} said={said} onAnswer={(yes) => { setSaid(yes); onSay(yes) }} />}</motion.div></AnimatePresence>
}

/** Something small, once a day at most. */
function Little({ flex, small: q, onPhoto, onSaid }: { flex: Flex; small: Small; onPhoto: (g: Goal) => void; onSaid: (stops?: string, seconds?: number) => void }) {
  const [said, setSaid] = useState<boolean>()
  // a yes takes something out of the next days: that is said right there
  const rest = q.kind === 'sit' && said ? pains(flex.state).find((x) => x.spot === 'sitbone') : undefined
  const [text, yes, no] = q.kind === 'quiet' ? [QUIET[q.spot], ['Yes', () => flex.quiet(true)], ['Not yet', () => flex.quiet(false)]] as const
    : q.kind === 'sit' ? ['Does it hurt right under your butt when you sit?', ['Yes', () => flex.hurts('sitbone', false)], ['No', flex.sits]] as const
      : q.kind === 'up' ? ['Do you train right after waking up?', ['Yes', () => flex.early(true, true)], ['No', () => flex.early(false, true)]] as const
        : q.kind === 'photo' ? [q.goal === 'feet' ? 'A photo of your feet, to see later what changed?' : 'A photo of your round back, to see later what changed?', ['Take it', () => onPhoto(q.goal)], ['Not now', () => flex.photo(q.goal, 'later')]] as const
        : q.kind === 'copy' ? ['Save a copy of your progress?', ['Save', () => void shareCopy().then((ok) => { if (ok) flex.copied() })], ['Not now', flex.copied]] as const
          : ['Eight weeks on this step is still normal. More help?', ['Yes', () => {}], ['No', () => flex.stalled(undefined)]] as const
  return <div data-small={q.kind}><Question bar text={text} yes={yes[0]} no={no[0]} said={said} reply={rest && `${restOf(rest, flex.today)}.`} onAnswer={(x) => { setSaid(x); (x ? yes : no)[1](); if (q.kind === 'photo' && x) return; onSaid(q.kind === 'stall' && x ? q.track : undefined, q.kind === 'sit' && x ? 3 : undefined) }} /></div>
}

/** Which side is behind. It goes first from the next time on, and gets a little more for a while. */
const BOTH: [0 | 1 | undefined, string, string][] = [[0, 'Left foot in front', MOREFOR], [1, 'Right foot in front', MOREFOR], [undefined, 'About the same', 'Good. Both sides get the same.']]
function Behind({ onPick }: { onPick: (side?: 0 | 1) => void }) {
  const [said, setSaid] = useState<number>()
  return (
    <>
      <Top bar><h2 className="t28">{said === undefined ? 'Hips square: which split is clearly higher?' : BOTH[said][1]}</h2>{said !== undefined && <p aria-live="polite" className="mt-2 text-ink2">{BOTH[said][2]}</p>}</Top>
      {said === undefined && <Low><div data-small="side" className="grid gap-2">{BOTH.map(([side, text], i) => <Cap key={text} data-side={side ?? 'same'} className="h-[52px]!" onClick={() => { setSaid(i); onPick(side) }}>{text}</Cap>)}</div></Low>}
    </>
  )
}

function Stops({ track, onPick }: { track: string; onPick: (w: What) => void }) {
  const [said, setSaid] = useState<What>(), all = STOPS[track] ?? STOPS.front
  return (
    <>
      <Top bar><h2 className="t28">{said ? all.find(([w]) => w === said)![1] : 'What stops you?'}</h2>{said && <p className="mt-2 text-ink2">{helpFor(track, said)}</p>}</Top>
      {!said && <Low><div className="grid gap-2">{all.map(([w, t]) => <Cap key={w} data-what={w} className="h-[52px]!" onClick={() => { setSaid(w); onPick(w) }}>{t}</Cap>)}</div></Low>}
    </>
  )
}
