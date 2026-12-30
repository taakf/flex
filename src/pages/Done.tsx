import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { cn } from 'cn'
import { wordsOf } from '@/app/ahead'
import { helpFor, MOREFOR, SPLIT, STOPS, type What } from '@/app/help'
import { allOf, marksOf, stepTitle, streakOf, titleOf, weekOf } from '@/app/journal'
import { shareCopy, type Flex } from '@/app/useFlex'
import { capital, QUIET, restOf, SURE } from '@/app/words'
import { depthName, depths, depthSaid, reaches, type Depth as Reading } from '@/engine/depth'
import { EX } from '@/engine/exercises'
import { liftOn, TRACKS } from '@/engine/program'
import { exerciseOf, pains, rungOf, type Question as Q } from '@/engine/plan'
import { dayOf, onceLine, sank, type Ended, type Small } from '@/engine/session'
import { stepAt } from '@/engine/steps'
import { unsaved } from '@/engine/store'
import type { Goal, Low as Depth, State } from '@/engine/types'
import { answerText, asking } from '@/engine/view'
import { play, sleepSound, wakeSound } from '@/lib/sound'
import { Badge, Cap, Checked, Fact, Main, Pic, Round, Tile, Word } from '@/ui/bits'
import { DepthLine, Wide } from '@/ui/Depth'
import { fresh, SOFT } from '@/ui/ease'
import { Close, Tick } from '@/ui/icons'
import { pictureOf } from '@/ui/photos'
import { Awake, Poster } from '@/ui/Question'
import { useSize } from '@/ui/size'
import { Week } from '@/ui/Week'

/* The end. First how low it got, and at most two more questions, each with one tap; then what the day was: minutes, the week, what was reached, and what comes tomorrow.
   The cross leads there at once: no question has to be answered. */

/** What still fits under the pelvis, and how high that stands above the floor, next to the others. */
const HOW: [Depth, string, number][] = [['higher', 'Higher', 92], ['forearm', 'Forearm', 76], ['handfist', 'Hand + fist', 55], ['hand', 'Hand', 37], ['fist', 'Fist', 23], ['fingers', '3 fingers', 12], ['flat', 'Flat', 3]]
/** The longer words get a little more room. */
const ROOM: Partial<Record<Depth, number>> = { forearm: 1.16, fingers: 1.06, hand: 0.95, fist: 0.9, flat: 0.92 }
/** The same between the mouth and the pelvis. */
const NEAR = HOW.map(([id, text, high]): typeof HOW[number] => [id, id === 'higher' ? 'More' : id === 'flat' ? 'Touch' : text, high])
const UNDER: Record<string, string> = { front: 'Your stiffer side, hips square: what still fits under your pelvis?', middle: 'What still fits under your pelvis?' }

/** Those that ask something after that: how many come is known once it was said how low one got. */
const ASKS = ['ask', 'reach', 'small']
type Card = { kind: 'low' } | { kind: 'ask'; q: Q } | { kind: 'step'; track: string } | { kind: 'reach' } | { kind: 'small'; small: Small } | { kind: 'stops'; track: string } | { kind: 'sum' }

/** One after the other. */
const card = { initial: { opacity: 0 }, animate: { opacity: 1, transition: { duration: 0.24, delay: 0.06, ease: SOFT } }, exit: { opacity: 0, transition: { duration: 0.12 } } }

export function Done({ flex, onClose, onPhoto }: { flex: Flex; onClose: (read?: string) => void; onPhoto: (g: Goal) => void }) {
  const { state } = flex
  // what there is to ask is settled when the page comes up: every answer changes the state
  const [{ ended, hint, small }] = useState(() => {
    const e = flex.ended!, x = flex.small
    return { ended: e, hint: e.asks.length || e.hero || e.reach || x ? undefined : onceLine(e.state), /* on the day of the reach only what is about pain comes on top of it: the rest is there tomorrow, too */ small: e.asks.length < 2 && (!e.reach || x?.kind === 'quiet' || x?.kind === 'sit') ? x : undefined }
  })
  /** Everything there is; `step`: the split went on by itself. */
  const cardsOf = (e: Ended, step?: string): Card[] => [...(ended.hero ? [{ kind: 'low' } as Card] : []), ...(step ? [{ kind: 'step', track: step } as Card] : []), ...e.asks.map((q): Card => ({ kind: 'ask', q })), ...(ended.reach ? [{ kind: 'reach' } as Card] : []), ...(small && !(small.kind === 'stall' && small.track === step) ? [{ kind: 'small', small } as Card] : []), { kind: 'sum' }]
  const [cards, setCards] = useState(() => cardsOf(ended)), [at, setAt] = useState(0), n = Math.min(at, cards.length - 1), c = cards[n]
  /** a split that goes on after all needs no help any more */
  const goesOn = (track: string) => setCards((l) => l.filter((x) => !(x.kind === 'small' && x.small.kind === 'stall' && x.small.track === track)))
  const more = (x: Card) => setCards((l) => [...l.slice(0, n + 1), x, ...l.slice(n + 1)])
  /** a new step can be heard: right after a tap, and then the speaker is given back */
  const rises = () => { wakeSound(); play('step'); sleepSound(1600) }
  /** How low it got is said: what it has answered is not asked any more, and a new step shows itself. */
  const sink = (low: Depth, turned: boolean) => {
    const { hero } = ended, e = sank(ended, low, dayOf(ended), turned), up = !!hero && rungOf(e.state, hero) > rungOf(ended.before, hero)
    flex.sank(low, turned)
    if (up) rises()
    setCards(cardsOf(e, up ? hero : undefined))
  }
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const next = (seconds = 1.8) => { clearTimeout(timer.current); timer.current = setTimeout(() => setAt(n + 1), seconds * 1000) }
  useEffect(() => () => clearTimeout(timer.current), [])
  const last = ended.before.log.at(-1), bed = !!last?.bed, main = last?.s === 'B' ? 'middle' : 'front', was = exerciseOf(ended.before, main)
  const about = c.kind === 'ask' ? c.q.track : c.kind === 'stops' || c.kind === 'step' ? c.track : c.kind === 'small' && c.small.kind === 'stall' ? c.small.track : undefined
  const moved = !!about && (c.kind === 'ask' || c.kind === 'step') && rungOf(state, about) > rungOf(ended.before, about)
  const her = c.kind === 'reach' ? EX.roundsit : c.kind === 'ask' && !moved ? asking(ended.before, c.q).ex : about ? exerciseOf(state, about) : was, pic = pictureOf(her.id, bed)
  // which of the questions this is, as many as there were when it came up
  const s = useSize(), part = ended.share !== undefined, asked = useMemo(() => [cards.slice(0, n + 1), cards].map((l) => l.filter((x) => ASKS.includes(x.kind)).length), [n]) // eslint-disable-line react-hooks/exhaustive-deps
  // a new step stays until one has seen it
  useEffect(() => { if (moved) clearTimeout(timer.current) }, [moved])
  const on = () => { clearTimeout(timer.current); setAt(n + 1) }, end = () => { clearTimeout(timer.current); if (c.kind === 'sum') onClose(hint?.id); else setAt(cards.length - 1) }
  return (
    <div className="page" data-screen="done" data-card={c.kind}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={`${n}${c.kind}`} className="absolute inset-0" {...card}><Awake>
          {c.kind === 'sum' ? <Sum flex={flex} ended={ended} hint={hint?.say} onClose={() => onClose(hint?.id)} />
            : c.kind === 'low' ? <HowLow flex={flex} before={ended.before} hero={ended.hero!} pic={pic} onPick={sink} onNext={on} />
              : c.kind === 'step' ? <NewStep flex={flex} track={c.track} moved={moved} pic={pic} onNext={on} onUndo={() => { flex.takeBack(c.track); next(0.9) }} />
                : c.kind === 'ask' ? <Step flex={flex} before={ended.before} q={c.q} moved={moved} pic={pic} onNext={on} onSay={(yes) => { flex.say(c.q, yes); if (yes && c.q.kind !== 'back') { rises(); goesOn(c.q.track) } next(yes ? 2.6 : 1.5) }} onUndo={() => { flex.takeBack(c.q.track); next(0.9) }} />
                  : c.kind === 'reach' ? <Reach flex={flex} pic={pic} onPick={flex.near} onNext={on} />
                    : c.kind === 'small' && c.small.kind === 'side' ? <Behind pic={pic} onPick={(side) => { flex.stiffer(side); next(side === undefined ? 1.8 : 3) }} />
                      : c.kind === 'small' ? <Little flex={flex} small={c.small} pic={pic} onPhoto={onPhoto} onSaid={(track, seconds = 1) => { if (track) more({ kind: 'stops', track }); next(track ? 0.4 : seconds) }} />
                        : <Stops track={c.track} pic={pic} onPick={(w) => { flex.stalled(w); next(3) }} />}
        </Awake></motion.div>
      </AnimatePresence>
      <header className={cn('top', c.kind !== 'sum' && 'bg-transparent!')}>
        {c.kind === 'sum' ? <span className="flex-1" /> : <p className={cn('flex min-w-0 flex-1 items-center gap-[10px]', s.land && 'justify-end')} data-asks={asked.join('/')}><Checked /><b className="t-strong">{part ? 'Practice saved' : 'Practice complete'}</b>{asked[1] > 1 && ASKS.includes(c.kind) && <span className={cn('t-label tn text-muted', !s.land && 'ml-auto')}>{asked[0]} of {asked[1]}</span>}</p>}
        <Round label={c.kind === 'sum' ? 'Close' : 'Skip the questions'} data-do="cross" onClick={end}><Close /></Round></header>
    </div>
  )
}

/** After one stretch on its own: one word, and back to its page. */
export function Just({ onClose }: { onClose: () => void }) {
  useEffect(() => { const t = setTimeout(onClose, 2600); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return <button type="button" className="page grid place-content-center justify-items-center gap-5" data-screen="just" onClick={onClose}><motion.span initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.4, ease: SOFT }}><Checked large /></motion.span><h1 className="t-display">Done.</h1></button>
}

/** What the day was. */
function Sum({ flex, ended: e, hint, onClose }: { flex: Flex; ended: Ended; hint?: string; onClose: () => void }) {
  const { state, today } = flex
  /* the day of the session, also when it is four in the morning by now */ const day = e.saved ? dayOf(e) : today, s = useSize(), little = e.share !== undefined, /* it can still be gone on with, today */ part = little && day === today, bad = unsaved(), all = allOf(state).sessions, low = s.H < 700, last = state.log.at(-1), now = marksOf(state).all.filter((x) => x.d === day), steps = now.filter((x) => x.ex), marks = [...steps, ...now.filter((x) => !x.ex && (x.id !== 'first' || now.length === 1))].slice(0, 3), streak = streakOf(state, day)
  // the answers may have changed what comes tomorrow
  return (
    <><div className="scroll pointer-events-auto"><div className="sheet-of" data-foot>
      <div className={cn('wrap', !s.land && 'narrow', s.land && 'grid grid-cols-2 items-start gap-x-8')}>
        <div>
          {!s.land && <motion.div className="w-fit" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.4, ease: SOFT }}><Checked large className={low ? 'size-[56px]! rounded-[18px]! text-[28px]!' : undefined} /></motion.div>}
          <h1 className={cn('t-display', !s.land && (low ? 'mt-3' : 'mt-5'))} data-end={little ? 'part' : 'whole'}>{little ? 'Practice saved.' : 'Practice complete.'}</h1>
          {bad ? <p role="alert" className="card mt-3 bg-warn-bg text-warn">Not saved. Is the storage of your phone full?</p> : <p className="mt-1 text-muted">{part ? 'Today’s session is still open.' : last ? `${titleOf(last)}${last.bed ? ', in bed' : ''}` : ''}</p>}
          <div className={cn('grid grid-cols-3 gap-2', low ? 'mt-4' : 'mt-5')}><Tile tone="inverse" n={e.minutes} text={e.minutes === 1 ? 'minute' : 'minutes'} /><Tile tone="accent" n={all} text={all === 1 ? 'session' : 'sessions'} /><Tile n={streak} text="day streak" data-streak={streak} /></div>
        </div>
        <div className={s.land ? 'pt-1' : low ? 'pt-4' : 'pt-6'}>
          <Week days={weekOf(state, day, today)} today={today} words={wordsOf({ ...flex, live: null, done: !part }, undefined, 6)} />
          {marks.length > 0 && <ul className="card tint mt-4 grid gap-3">{marks.map((m) => <li key={m.id} className="flex items-center gap-4" data-mark={m.id}>{m.ex ? <Pic id={m.ex} className="h-[56px] w-[80px] bg-canvas!" /> : <span className="grid w-[80px] flex-none place-items-center"><Badge tone="accent"><Tick /></Badge></span>}<span className="min-w-0"><span className="t-label block text-muted">{m.ex ? 'New step, from now on' : 'Milestone'}</span><b className="t-strong block">{m.title}</b></span></li>)}</ul>}
          {hint && <p className="mt-5 text-pretty text-muted" data-hint>{hint}</p>}
          <Fact className="mt-3" pic={<Pic id={pictureOf(e.picture.id)} className="h-[60px] w-[88px]" />} title={part ? 'Still today' : day === today ? 'Tomorrow' : 'Next'} sub={part ? `${e.next.title}, or finish it later` : e.next.title} />
        </div>
      </div>
    </div></div>
    <div className="foot"><div className="wrap narrow"><Main data-do="close" onClick={onClose}>Back to Today</Main></div></div></>
  )
}

/** Seven heights that stand on one floor, as far apart as they are. After the tap the day falls to its place on the way there, and it stays until one goes on: all of it in the same room, so that nothing jumps. */
function Heights({ of, low, all, today, reach, turn, onPick, onNext }: { of: typeof HOW; low?: Depth; /** every reading, with the one just made */ all: Reading[]; today: string; reach?: boolean; /** what else can be said about it */ turn?: ReactNode; onPick: (l: Depth) => void; onNext: () => void }) {
  const s = useSize(), /* on its side the question gives up its room for it */ high = s.land ? (low ? 188 : 160) : s.H < 700 ? 212 : 240, left = high - (low ? 64 : 0), k = (left - 52) / 92
  return (
    <div className="flex flex-col justify-between" style={{ height: high }}>
    <AnimatePresence mode="wait" initial={false}>
      {low && all.length > 1 ? <motion.div key="line" className="card p-4!" {...fresh(0.3, 0.3)}><Wide>{(w) => <DepthLine all={all} today={today} w={w} h={left - 32} reach={reach} drop />}</Wide></motion.div>
        : <motion.div key="heights" className="heights flex" {...fresh(0)}>{of.map(([id, text, tall]) => (
          <button key={id} type="button" data-low={id} aria-label={text} aria-pressed={low === id} disabled={!!low} className="press flex min-w-0 flex-col justify-end opacity-100!" style={{ flex: `${(s.W > 340 && ROOM[id]) || 1} 1 0`, height: left }} onClick={() => onPick(id)}>
            <i className={cn('mx-[2px] block rounded-t-[8px] transition-[height,background-color] duration-200', low === id ? 'bg-focus' : 'bg-accent', low && low !== id && 'opacity-45')} style={{ height: Math.round(tall * k), ...(id === 'higher' ? { maskImage: 'linear-gradient(transparent, #000 70%)', WebkitMaskImage: 'linear-gradient(transparent, #000 70%)' } : {}) }} />
            <i className="block h-[2px] bg-ink" />
            <span className={cn('name mt-2 block h-[36px] text-center font-semibold whitespace-pre', low && low !== id && 'text-muted')}>{text.replace(/ (?=\+|fingers)/, '\n')}</span>
          </button>
        ))}</motion.div>}
    </AnimatePresence>
    {low && <Awake time={0.6} flow><div className={cn('grid gap-2', turn && 'grid-cols-2')}>{turn}<Main data-do="next" onClick={onNext}>Continue</Main></div></Awake>}
    </div>
  )
}

/** What that means, in words: "A hand to go." On the day it is flat the title says so. With something under the feet that is said first: the same fist then means another depth. */
const leftOf = (all: Reading[], reach = false, up = '') => { const x = depthName(all.at(-1)!.cm, reach); return up ? `${up}: ${x}.` : depthSaid(all, reach).startsWith(capital(x)) ? undefined : `${capital(x)}.` }
/** What lies under the feet on the step that was trained. */
const upOf = (s: State, hero: string) => { const lv = rungOf(s, hero), up = liftOn(hero, lv), { levels } = TRACKS[hero], high = levels.at(-1)!.higher; return !up ? '' : lv < levels.length - 1 ? 'One foot is up' : `Your feet are ${high!.marks[lv - levels.length + 1]} up` }
const FLOOR = HOW.map((x): typeof HOW[number] => (x[0] === 'flat' ? ['flat', 'Floor', x[2]] : x))

/** "How low did you get?" In a front split turned hips make it look lower than it is: one tap says so, and then the day does not count for the line. */
function HowLow({ flex, before, hero, pic, onPick, onNext }: { flex: Flex; before: State; hero: string; pic: string; onPick: (l: Depth, turned: boolean) => void; onNext: () => void }) {
  const [low, setLow] = useState<Depth>(), [turned, setTurned] = useState(false), all = low ? depths(flex.state, hero) : [], said = !!low && !!all.length, up = upOf(before, hero)
  const say = (l: Depth, t: boolean) => { setLow(l); setTurned(t); onPick(l, t) }
  return (
    <Poster pic={pic} head={capital(SPLIT[hero] ?? '')} title={said ? depthSaid(all) : 'How low did you get?'} sub={said ? leftOf(all, false, turned ? '' : up) : UNDER[hero]} keep={{ title: 'How low did you get?', sub: UNDER[hero] }} key="low"
      foot={<Heights of={up ? FLOOR : HOW} low={low} all={all} today={flex.today} onPick={(l) => say(l, false)} onNext={onNext} turn={hero === 'front' && said && <Cap data-do="turned" className="min-h-[56px]!" onClick={() => say(low, !turned)}>{turned ? 'No, my hips were square' : 'My hips were turned'}</Cap>} />} />
  )
}

/** "How close did you get?" Once a week: it changes no step, it only draws the way there. */
const CLOSE = { title: 'How close did you get?', sub: 'What still fits between your mouth and your pelvis?' }
function Reach({ flex, pic, onPick, onNext }: { flex: Flex; pic: string; onPick: (l: Depth) => void; onNext: () => void }) {
  const [low, setLow] = useState<Depth>(), all = low ? reaches(flex.state) : [], said = !!low && !!all.length
  return <Poster pic={pic} head="The reach" title={said ? depthSaid(all, true) : CLOSE.title} sub={said ? leftOf(all, true) : CLOSE.sub} keep={CLOSE} foot={<Heights of={NEAR} low={low} all={all} today={flex.today} reach onPick={(l) => { setLow(l); onPick(l) }} onNext={onNext} />} />
}

/** She takes the new position, and its name is the title. */
function NewStep({ flex, track, moved, pic, onNext, onUndo }: { flex: Flex; track: string; moved: boolean; pic: string; onNext: () => void; onUndo: () => void }) {
  return <Poster pic={pic} head={moved ? 'New step' : 'It stays'} title={<span data-moved={track}>{stepTitle(track, stepAt(track, rungOf(flex.state, track)))}</span>} sub={moved ? 'From next time on.' : undefined}
    foot={<Awake time={0.9} flow><Main data-do="next" onClick={onNext}>Continue</Main>{moved && <div className="mt-1 flex justify-center"><Word data-do="takeback" className="justify-center px-4" onClick={onUndo}>Undo</Word></div>}</Awake>} />
}

/** The question about the next step; with a yes she takes the new position, and its name is the title. */
function Step({ flex, before, q, moved, pic, onNext, onSay, onUndo }: { flex: Flex; before: State; q: Q; moved: boolean; pic: string; onNext: () => void; onSay: (yes: boolean) => void; onUndo: () => void }) {
  const [said, setSaid] = useState<boolean>(), a = asking(before, q)
  return moved ? <NewStep flex={flex} track={q.track} moved pic={pic} onNext={onNext} onUndo={() => { setSaid(false); onUndo() }} />
    : <Poster pic={pic} head={a.head} title={a.text} foot={<Two yes={a.yes} no={a.no} said={said} reply={said === undefined ? undefined : answerText(q, said)} onAnswer={(yes) => { setSaid(yes); onSay(yes) }} />} />
}

/** Two answers, yes always first; the one that was tapped stays, and what it changes stands above them. */
function Two({ yes, no, said, reply, onAnswer }: { yes: string; no: string; said?: boolean; reply?: string; onAnswer: (yes: boolean) => void }) {
  return (
    <>
      <p aria-live="polite" className="mb-3 min-h-[23px] text-muted">{reply}</p>
      <div className="grid grid-cols-2 gap-2">{([[true, 'yes', yes], [false, 'no', no]] as const).map(([v, id, text]) => <Cap key={id} data-do={id} on={said === v} disabled={said !== undefined} className="min-h-[56px]! text-[16px]! opacity-100!" onClick={() => onAnswer(v)}>{text}</Cap>)}</div>
    </>
  )
}

/** Something small, once a day at most. */
function Little({ flex, small: q, pic, onPhoto, onSaid }: { flex: Flex; small: Small; pic: string; onPhoto: (g: Goal) => void; onSaid: (stops?: string, seconds?: number) => void }) {
  const [said, setSaid] = useState<boolean>()
  // a yes takes something out of the next days: that is said right there
  const rest = q.kind === 'sit' && said ? pains(flex.state).find((x) => x.spot === 'sitbone') : undefined
  const sure = q.kind === 'quiet' && said && pains(flex.state).some((x) => x.spot === q.spot)
  const [text, yes, no] = q.kind === 'quiet' ? [QUIET[q.spot], ['Yes', () => flex.quiet(true)], ['Not yet', () => flex.quiet(false)]] as const
    : q.kind === 'sit' ? ['Does it hurt right under your butt when you sit?', ['Yes', () => flex.hurts('sitbone', false)], ['No', flex.sits]] as const
      : q.kind === 'up' ? ['Do you train right after waking up?', ['Yes', () => flex.early(true, true)], ['No', () => flex.early(false, true)]] as const
        : q.kind === 'photo' ? [q.goal === 'feet' ? 'A photo of your feet, to see later what changed?' : 'A photo of your round back, to see later what changed?', ['Take it', () => onPhoto(q.goal)], ['Not now', () => flex.photo(q.goal, 'later')]] as const
          : q.kind === 'copy' ? ['Save a copy of your progress?', ['Save', () => void shareCopy().then((ok) => { if (ok) flex.copied() })], ['Not now', flex.copied]] as const
            : ['Eight weeks on this step is still normal. More help?', ['Yes', () => {}], ['No', () => flex.stalled(undefined)]] as const
  return <div data-small={q.kind}><Poster pic={q.kind === 'sit' ? 'airpoint' : pic} head={q.kind === 'stall' ? capital(SPLIT[q.track] ?? '') : undefined} title={text} foot={<Two yes={yes[0]} no={no[0]} said={said} reply={rest ? `${restOf(rest, flex.today)}.` : sure ? SURE : undefined} onAnswer={(x) => { setSaid(x); (x ? yes : no)[1](); if (q.kind === 'photo' && x) return; onSaid(q.kind === 'stall' && x ? q.track : undefined, x && (q.kind === 'sit' || (q.kind === 'quiet' && q.spot === 'sitbone')) ? 3 : undefined) }} />} /></div>
}

const Choose = ({ all, onPick }: { all: { id: string; text: string; data: Record<`data-${string}`, unknown> }[]; onPick: (i: number) => void }): ReactNode => <div className="grid gap-2">{all.map((x, i) => <Cap key={x.id} className="min-h-[54px]!" {...x.data} onClick={() => onPick(i)}>{x.text}</Cap>)}</div>

/** Which side is behind. It goes first from the next time on, and gets a little more for a while. */
const BOTH: [0 | 1 | undefined, string, string][] = [[0, 'Left foot in front', MOREFOR], [1, 'Right foot in front', MOREFOR], [undefined, 'About the same', 'Good. Both sides get the same.']]
function Behind({ pic, onPick }: { pic: string; onPick: (side?: 0 | 1) => void }) {
  const [said, setSaid] = useState<number>()
  return <div data-small="side"><Poster pic={pic} head="Front split" title={said === undefined ? 'Hips square: which split is clearly higher?' : BOTH[said][1]} sub={said === undefined ? undefined : BOTH[said][2]} foot={said === undefined ? <Choose all={BOTH.map(([side, text]) => ({ id: text, text, data: { 'data-side': side ?? 'same' } }))} onPick={(i) => { setSaid(i); onPick(BOTH[i][0]) }} /> : null} /></div>
}

function Stops({ track, pic, onPick }: { track: string; pic: string; onPick: (w: What) => void }) {
  const [said, setSaid] = useState<What>(), all = STOPS[track] ?? STOPS.front
  return <Poster pic={pic} head={capital(SPLIT[track] ?? '')} title={said ? all.find(([w]) => w === said)![1] : 'What stops you?'} sub={said && helpFor(track, said)} foot={said ? null : <Choose all={all.map(([w, text]) => ({ id: w, text, data: { 'data-what': w } }))} onPick={(i) => { setSaid(all[i][0]); onPick(all[i][0]) }} />} />
}
