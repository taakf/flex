import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { shareCopy, type Flex } from '@/app/useFlex'
import { capital, QUIET } from '@/app/words'
import { EX } from '@/engine/exercises'
import type { Felt, Goal, State } from '@/engine/types'
import { exerciseOf, rungOf, trains, wayOf, type Question as Q } from '@/engine/plan'
import { unsaved } from '@/engine/store'
import { mayStep, onceLine, type Small } from '@/engine/session'
import { answerText, asking, stepName } from '@/engine/view'
import { Cap, Main, Round, Word } from '@/ui/bits'
import { fresh, SOFT } from '@/ui/ease'
import { Close } from '@/ui/icons'
import { pictureOf } from '@/ui/photos'
import { Awake, Low, Question, Top } from '@/ui/Question'
import { useScene } from '@/ui/Room'
import { useSize } from '@/ui/size'

/* The end. The light in the muscle flares up once and goes out, and the room is as bright as it gets: the half circle is whole, the sun is up behind her.
   It stays until somebody taps. At most two questions wait behind a button, each with one tap; after the last answer it goes home by itself. */

const HOW: [Felt, string][] = [['hard', 'Too hard'], ['right', 'Just right'], ['easy', 'Too easy']]
const THEN: Record<Felt, string> = { easy: 'Then go a little deeper next time.', right: 'Good. More of the same.', hard: 'Then stay a little higher next time.' }
const SPLIT: Record<string, string> = { front: 'front split', middle: 'middle split' }

type What = NonNullable<NonNullable<State['stall']>['what']>
/** What stops a split that has stood still for four weeks. */
const STOPS: Record<string, [What, string][]> = {
  front: [['front', 'The hip of my back leg'], ['back', 'The thigh of my front leg'], ['pinch', 'A pinch in the hip'], ['unsure', 'I can’t tell']],
  // bone on bone stops hard; turned a little, the leg gets past it
  middle: [['inner', 'My inner thighs'], ['pinch', 'A pinch or a hard stop'], ['unsure', 'I can’t tell']],
}
const MORE = 'One more round for it, for four weeks.'
const HELP: Record<What, string> = { front: MORE, back: MORE, inner: MORE, pinch: 'Stay a little higher, just before it pinches.', unsure: 'Go on as before.' }
const helpFor = (track: string, w: What) => (track === 'middle' && w === 'pinch' ? 'Stay a little higher, turn your knees up a little.' : HELP[w])

type Card = { kind: 'done' } | { kind: 'ask'; q: Q } | { kind: 'small'; small: Small } | { kind: 'stops'; track: string }

/** One after the other. */
const card = { initial: { opacity: 0 }, animate: { opacity: 1, transition: { duration: 0.3, delay: 0.14, ease: SOFT } }, exit: { opacity: 0, transition: { duration: 0.12 } } }

export function Done({ flex, onClose, onPhoto }: { flex: Flex; onClose: (read?: string) => void; onPhoto: (g: Goal) => void }) {
  const s = useSize(), { state } = flex
  // what there is to ask is settled when the page comes up: every answer changes the state
  const [{ ended, hint }] = useState(() => { const e = flex.ended!; return { ended: e, hint: e.asks.length || e.hero || flex.small ? undefined : onceLine(e.state) } })
  const [cards, setCards] = useState((): Card[] => [{ kind: 'done' }, ...ended.asks.map((q): Card => ({ kind: 'ask', q })), ...(ended.asks.length < 2 && flex.small ? [{ kind: 'small', small: flex.small } as Card] : [])])
  const [at, setAt] = useState(0), [flare, setFlare] = useState(true), n = Math.min(at, cards.length - 1), c = cards[n]
  const more = (x: Card) => setCards((l) => [...l.slice(0, n + 1), x, ...l.slice(n + 1)])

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
  const last = ended.before.log.at(-1), bed = !!last?.bed, main = last?.s === 'B' ? 'middle' : 'front', [step, steps] = wayOf(ended.before, main), was = exerciseOf(ended.before, main)
  const about = c.kind === 'ask' ? c.q.track : c.kind === 'stops' ? c.track : c.kind === 'small' && c.small.kind === 'stall' ? c.small.track : undefined
  const moved = !!about && c.kind === 'ask' && rungOf(state, about) > rungOf(ended.before, about)
  const her = c.kind === 'small' && c.small.kind === 'blocks' ? EX.splitblocks : c.kind === 'ask' && !moved ? asking(ended.before, c.q).ex : about ? exerciseOf(state, about) : was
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
                <h1 className="t64">{part ? `${all} min` : 'Done'}</h1>
                {unsaved() ? <p className="t22 mt-3">Not saved. Is the storage of your phone full?</p> : part ? <p className="t22 mt-3">Today’s session is still open.</p> : <><p className="t22 mt-3">{all} {all > 1 ? 'minutes' : 'minute'}</p><p className="t22 text-ink2">{trains(ended.before, main) ? `${capital(SPLIT[main])}, step ${Math.max(step, 1)} of ${steps}` : `Tomorrow: ${ended.next.title.toLowerCase()}`}</p></>}
              </Top>
              <Low>
                <Late>
                  {ended.hero ? <Felt3 split={SPLIT[ended.hero]} onPick={(f) => {
                    flex.rate(f)
                    const q = f === 'easy' ? mayStep(ended) : undefined
                    if (q) more({ kind: 'ask', q })
                    next(q ? 0.7 : 1.8)
                  }} /> : <>
                    {hint && <p className="mb-5 text-balance text-ink2">{hint.say}</p>}
                    <Main data-do={cards.length > 1 ? 'questions' : 'close'} onClick={() => (cards.length > 1 ? setAt(1) : onClose(hint?.id))}>{cards.length > 1 ? 'Continue' : 'Close'}</Main>
                  </>}
                </Late>
              </Low>
            </>
          ) : c.kind === 'ask' ? <Step flex={flex} before={ended.before} q={c.q} moved={moved} then={last1 ? 'Close' : 'Continue'} onNext={() => setAt(n + 1)} onSay={(yes) => { flex.say(c.q, yes); next(yes ? 2.6 : 1.5) }} onUndo={() => { flex.takeBack(c.q.track); next(0.9) }} />
            : c.kind === 'small' ? <Little flex={flex} small={c.small} onPhoto={onPhoto} onSaid={(track, read) => { if (track) more({ kind: 'stops', track }); next(track ? 0.4 : read ? 3 : 1) }} />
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

function Felt3({ split, onPick }: { split: string; onPick: (f: Felt) => void }) {
  const [felt, setFelt] = useState<Felt>()
  return (
    <>
      <AnimatePresence mode="wait" initial={false}><motion.p key={felt ?? 'ask'} className="t22" aria-live="polite" {...fresh(0.02, 0.24)}>{felt ? THEN[felt] : `How was the ${split}?`}</motion.p></AnimatePresence>
      <div className="mt-4 flex gap-2">{HOW.map(([id, text]) => <Cap key={id} data-felt={id} on={felt === id} disabled={!!felt} className="px-0" onClick={() => { setFelt(id); onPick(id) }}>{text}</Cap>)}</div>
    </>
  )
}

/** The question about the next step; with a yes she takes the new position, and its name is the title. */
function Step({ flex, before, q, moved, then, onNext, onSay, onUndo }: { flex: Flex; before: State; q: Q; moved: boolean; then: string; onNext: () => void; onSay: (yes: boolean) => void; onUndo: () => void }) {
  const [said, setSaid] = useState<boolean>(), a = asking(before, q)
  return <AnimatePresence mode="wait" initial={false}><motion.div key={moved ? 'new' : 'ask'} className="absolute inset-0" {...fresh(0.1)}>{moved ? <>
    <Top bar>
      <p className="text-ink2">New step</p>
      <h2 className="t44 mt-1" data-moved={q.track}>{capital(stepName(q.track, exerciseOf(flex.state, q.track)))}</h2>
      <Word data-do="takeback" className="mt-1 min-w-12 text-left text-ink2" onClick={() => { setSaid(false); onUndo() }}>Undo</Word>
    </Top>
    <Awake time={0.9}><Low><Main data-do="next" onClick={onNext}>{then}</Main></Low></Awake>
  </> : <Question bar {...a} reply={said === undefined ? undefined : answerText(q, said)} said={said} onAnswer={(yes) => { setSaid(yes); onSay(yes) }} />}</motion.div></AnimatePresence>
}

/** Something small, once a day at most. */
function Little({ flex, small: q, onPhoto, onSaid }: { flex: Flex; small: Small; onPhoto: (g: Goal) => void; onSaid: (stops?: string, read?: boolean) => void }) {
  const [said, setSaid] = useState<boolean>()
  const [text, yes, no] = q.kind === 'quiet' ? [QUIET[q.spot], ['Yes', () => flex.quiet(true)], ['Not yet', () => flex.quiet(false)]] as const
    : q.kind === 'sit' ? ['Does it hurt right under your butt when you sit?', ['Yes', () => flex.hurts('sitbone', false)], ['No', flex.sits]] as const
      : q.kind === 'up' ? ['Do you train right after waking up?', ['Yes', () => flex.early(true, true)], ['No', () => flex.early(false, true)]] as const
        : q.kind === 'blocks' ? ['Two yoga blocks or thick books at home?', ['Yes', () => flex.hasBlocks(true)], ['No', () => flex.hasBlocks(false)]] as const
        : q.kind === 'photo' ? [q.goal === 'feet' ? 'A photo of your feet, to see later what changed?' : 'A photo of your round back, to see later what changed?', ['Take it', () => onPhoto(q.goal)], ['Not now', () => flex.photo(q.goal, 'later')]] as const
        : q.kind === 'copy' ? ['Save a copy of your progress?', ['Save', () => void shareCopy().then((ok) => { if (ok) flex.copied() })], ['Not now', flex.copied]] as const
          : ['Four weeks on this step is normal. More help?', ['Yes', () => {}], ['No', () => flex.stalled('unsure')]] as const
  return <div data-small={q.kind}><Question bar text={text} reply={said && q.kind === 'blocks' ? 'Put your hands on them in the front split. Your chest stays up.' : undefined} yes={yes[0]} no={no[0]} said={said} onAnswer={(x) => { setSaid(x); (x ? yes : no)[1](); if (q.kind === 'photo' && x) return; onSaid(q.kind === 'stall' && x ? q.track : undefined, q.kind === 'blocks' && x) }} /></div>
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
