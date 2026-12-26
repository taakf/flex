import { useMemo, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChartNoAxesColumnIncreasing, ChevronDown, PersonStanding, Rows3, SlidersHorizontal, type LucideIcon } from 'lucide-react'
import { shareCopy, type Flex } from '@/app/useFlex'
import { exerciseOf } from '@/engine/plan'
import { GOALS } from '@/engine/program'
import type { Exercise, Need, Place, PlayItem, Session, Spot } from '@/engine/types'
import { toGo } from '@/engine/run'
import { pictureOf } from '@/stage/figure'
import { fit, lift, matOf, put, skyAt, useGeo, widthOf, type Geo, type Placed } from '@/look/geo'
import { Band, Broken, Choice, Word } from '@/look/bits'
import { Page } from '@/look/Page'
import { Detail, detailWidth } from '@/look/Her'
import { tie, Thread } from '@/look/Tie'
import { CUTS, fetch, SHOWS, THING } from '@/look/cuts'
import { asFirst } from '@/look/hang'
import { fresh } from '@/look/ease'
import { goTop } from '@/look/Num'
import { Week } from '@/look/Week'

/* The first page: the name of the day, her at her own step, the one thing to fetch, one field that starts. */

export type To = 'list' | 'progress' | 'hurts' | 'settings' | 'stalled'
const PLACES: [Place, string][] = [['anywhere', 'Anywhere'], ['home', 'At home'], ['bed', 'In bed']]
const DOORS: [To, string, LucideIcon][] = [['list', 'Exercises', Rows3], ['progress', 'Progress', ChartNoAxesColumnIncreasing], ['hurts', 'It hurts', PersonStanding], ['settings', 'Settings', SlidersHorizontal]]
const QUIET: Record<Spot, string> = {
  sitbone: 'Is it quiet under your butt again?', hip: 'Is the front of your hip quiet again?', groin: 'Is your inner thigh quiet again?', knee: 'Is your knee quiet again?',
  back: 'Is your low back quiet again?', neck: 'Is your neck quiet again?', shoulder: 'Is your shoulder quiet again?', wrist: 'Is your wrist quiet again?', foot: 'Is your foot quiet again?',
}

/** The picture of a day: the split itself, or what comes in its place. */
export function coverOf(s: Session, items: PlayItem[]): Exercise | undefined {
  const help = GOALS.find((g) => g.way.includes(s.hero))?.help ?? []
  return [s.hero, ...help].map((t) => items.find((i) => i.track === t && !i.prep)?.ex).find(Boolean) ?? items[0]?.ex
}

export function Today({ flex, short, onShort, go }: { flex: Flex; short: boolean; onShort: (s: boolean) => void; go: (to: To) => void }) {
  const g = useGeo(true), k = g.k, { live, done, small, state, missing } = flex
  // on its side: the words on the left page, she on the right one
  const edge = g.land ? g.spine - 6 : g.W - g.m, far = g.W - edge, left = useMemo(() => (g.land ? { ...g, W: edge + g.m, x0: g.m, x1: edge } : g), [g, edge])
  const [placing, setPlacing] = useState(false)
  const plan = live?.plan ?? (short && !done ? flex.short : flex.plan), { session } = plan
  const ex = coverOf(session, plan.items) ?? exerciseOf(state, session.hero), bed = plan.place === 'bed'
  const needs = live || done || small || short ? [] : flex.needs.filter((n) => CUTS[cutOf(n, flex.plan.items)])
  const q = !live && !done && small ? ASK[small.kind](small as never) : undefined, said = q ? fit(q, { width: edge - g.m, size: g.how, lines: 2 }) : undefined

  // ── her place: as large as the page, as high as the name lets her ──────────
  const c = useMemo(() => {
    if (g.land) {
      const lines = done ? ['Tomorrow', session.title] : [session.title], size = Math.min(done ? 54 * k : 64 * k, ...lines.map((l) => (edge - g.m) / widthOf(l, 'cut')))
      const field = done ? g.H : goTop(g), doors = field - (done ? g.sb + 16 : 24 * k), p = put(pictureOf(ex.id, bed), { x: g.spine + 8, w: g.W - g.spine - 8 - g.sr * 0.55, bottom: field - (done ? g.sb + 8 : 10), h: field - g.st - 14, of: 'end', mirror: asFirst(ex), clear: edge + 8 })
      return { lines, size, cap: g.st + 4, field, doors, where: doors - 44, p, mat: matOf(p), under: g.st + 4 + lines.length * size * 0.87 + 14 * k }
    }
    const lines = done ? ['Tomorrow', session.title] : session.title.split(/ (?=\S+$)/)
    const size = Math.min(g.xl, ...lines.map((l) => (g.W - 2 * g.m) / widthOf(l, 'cut'))), cap = g.st + 38
    // from below: the four ways into the app, the field that starts, and the two choices right above it
    const doors = g.H, field = g.H - g.tabs - (g.small ? 68 : 82 * k), where = (done ? g.H - g.tabs : field) - (g.small ? 21 : 27 * k)
    const under = said ? said.lines.length * said.size * 1.16 + 62 : needs.length ? (needs.length > 1 ? 116 : 92) * k : 18 * k
    const want = said ? under : needs.length ? (needs.length > 1 ? 150 : 132) * k : 26 * k
    return { lines, size, cap, field, doors, where, under: 0, ...stand(g, pictureOf(ex.id, bed), asFirst(ex), lines, size, cap, where - lift(g.sm) - under, where - lift(g.sm) - want) }
  }, [g, edge, ex, bed, done, session.title, said?.lines.length, said?.size, needs.length]) // eslint-disable-line react-hooks/exhaustive-deps
  const y0 = g.land ? c.under : c.mat + 15 * k, y1 = c.where - lift(g.sm) - 5 * k
  const row = (b: number) => ({ top: b - lift(g.sm), fontSize: g.sm })
  const n = live ? Math.max(1, Math.round(toGo(live.run) / 60)) : plan.minutes, minutes = live ? `${n} ${n > 1 ? 'minutes' : 'minute'} left` : `${plan.light ? 'Light, ' : plan.sore ? 'Soft, ' : ''}${n} minutes`
  /** something rests today: its way in stands out */
  const rests = (to: To) => to === 'hurts' && (!!state.hurt || state.sore === flex.today)
  const places = PLACES.filter(([p]) => p !== 'home' || state.kit.length || flex.place === 'home')

  return (
    <Page g={g} name="today" floor={c.mat - 42 * k} field={done ? undefined : c.field} hero={c.p} data-session={session.id} data-ex={ex.id} data-where={flex.place} data-state={live ? 'left' : done ? 'done' : 'ready'}>
      <h1 className="cut absolute whitespace-nowrap" style={{ left: g.m - c.size * 0.05, top: c.cap - c.size * 0.126, fontSize: c.size, lineHeight: 0.87 }}>
        {c.lines.map((l, i) => <span key={l} className={`block ${done && !i ? 'text-quiet' : ''}`}>{l}</span>)}
      </h1>

      {!g.land && <Week g={g} state={state} today={flex.today} top={g.st + 8} />}

      <AnimatePresence initial={false} mode="popLayout">
        {said && small ? (
          <motion.div key={small.kind} className="absolute" style={{ left: g.m, top: y0 }} {...fresh()} exit={{ opacity: 0, transition: { duration: 0.1 } }} data-small={small.kind}>
            <p className="whitespace-nowrap" style={{ fontSize: said.size, lineHeight: 1.16 }}><Broken lines={said.lines} /></p>
            <div className="flex" style={{ gap: 32 * k, fontSize: g.tx }}>
              {small.kind === 'quiet' && <><Word data-do="yes" onClick={() => flex.quiet(true)}>Yes</Word><Word data-do="no" onClick={() => flex.quiet(false)}>Not yet</Word></>}
              {small.kind === 'sit' && <><Word data-do="yes" onClick={() => flex.hurts('sitbone', false)}>Yes</Word><Word data-do="no" onClick={flex.sits}>No</Word></>}
              {small.kind === 'copy' && <><Word data-do="yes" onClick={() => void shareCopy().then((ok) => { if (ok) flex.copied() })}>Save</Word><Word data-do="no" onClick={flex.copied}>Not now</Word></>}
              {small.kind === 'stall' && <><Word data-do="yes" onClick={() => go('stalled')}>Yes</Word><Word data-do="no" onClick={() => flex.stalled('unsure')}>No</Word></>}
            </div>
          </motion.div>
        ) : needs.length ? (
          <motion.div key="needs" className="absolute inset-0" {...fresh()} exit={{ opacity: 0, transition: { duration: 0.1 } }}>
            {needs.length === 1 ? <One g={left} need={needs[0]} place={flex.place} items={flex.plan.items} y0={y0} y1={y1} gone={missing.includes(needs[0])} onGone={(x) => flex.notHere(needs[0], x)} />
              : <Several g={left} needs={needs} y0={y0} y1={y1} missing={missing} onGone={flex.notHere} />}
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className="absolute flex justify-between" style={{ left: g.m, right: far, ...row(c.where) }}>
        {live ? <><Word data-do="drop" onClick={flex.drop}>End it</Word></>
          : done ? <><span className="leading-[44px] text-quiet">Done for today</span><Word data-do="start" onClick={() => flex.start(false)}>Do it now</Word></>
            : <>
              {placing ? <Choice k={k} name="Where" all={places} on={flex.place} data="place" onPick={(p) => { if (p !== flex.place) flex.setPlace(p); setPlacing(false) }} />
                : <>
                  <button data-place={flex.place} aria-expanded={false} className="press flex h-11 items-center" style={{ gap: 5 * k }} onClick={() => setPlacing(true)}>{PLACES.find(([p]) => p === flex.place)![1]}<ChevronDown aria-hidden size={g.sm} strokeWidth={2} className="text-quiet" /></button>
                  <Choice k={k} name="How long" all={[['full', `${flex.plan.minutes} min`], ['short', `${flex.short.minutes} min`]]} on={short ? 'short' : 'full'} data="long" onPick={(x) => onShort(x === 'short')} />
                </>}
            </>}
      </div>
      {g.land ? (
        <nav className="absolute flex justify-between" style={{ left: g.m, right: far, ...row(c.doors) }}>
          {DOORS.map(([to, t]) => <Word key={to} quiet={!rests(to)} on={rests(to) || undefined} data-do={to} onClick={() => go(to)}>{t}</Word>)}
        </nav>
      ) : null}
      {!done && <Band g={g} y={c.field} end={g.land ? undefined : g.H - g.tabs} name={live ? 'goon' : 'start'} label={live ? 'Go on' : 'Start'} side={<Trade key={minutes} from={-18}>{minutes}</Trade>} onClick={() => (live ? flex.goOn() : flex.start(short))} />}
      {!g.land && (
        <nav className="absolute inset-x-0 bottom-0 flex bg-page" style={{ height: g.tabs, paddingInline: g.m - 14 }}>
          {DOORS.map(([to, t, Icon]) => (
            <button key={to} data-do={to} aria-current={rests(to) || undefined} className={`press flex min-w-0 flex-1 flex-col items-center ${rests(to) ? 'text-ink' : 'text-quiet'}`} style={{ paddingTop: g.small ? 8 : 10, gap: 4 }} onClick={() => go(to)}>
              <Icon aria-hidden size={22} strokeWidth={1.7} /><span className="leading-none whitespace-nowrap" style={{ fontSize: 13 }}>{t}</span>
            </button>
          ))}
        </nav>
      )}
    </Page>
  )
}

const ASK = { sit: () => 'Does sitting hurt high up under your butt?', quiet: ({ spot }: { spot: Spot }) => QUIET[spot], copy: () => 'Save a copy of your progress?', stall: () => 'Six weeks here is normal. More help?' }

/** The two lengths change places, so that nobody starts the wrong one. */
const Trade = ({ children, from }: { children: ReactNode; from: number }) => <motion.span className="inline-block" initial={{ y: from, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.26 }}>{children}</motion.span>

/** She stands as large and as high as the two lines of the name allow; `most` = the lowest line her mat may reach, `like` = where it would end best. */
function stand(g: Geo, id: string, mirror: boolean, lines: string[], size: number, cap: number, most: number, like: number): { p: Placed; mat: number } {
  const k = g.k, first = cap + 0.713 * size, x = lines.map((l) => g.m + widthOf(l, 'cut') * size + 12 * k)
  const foot = lines.map((l, i) => first + i * 0.87 * size + (/[gjpqy]/.test(l) ? 0.21 : 0.03) * size + 8 * k)
  const last = lines.length - 1, right = Math.max(...x)
  const lowest = (p: Placed) => Math.max(cap - 4 - skyAt(p, right, g.W), foot[last] - skyAt(p, 0, x[last]), last && x[0] > x[last] ? foot[0] - skyAt(p, x[last], x[0]) : -1e6)
  let best: { p: Placed; mat: number } | undefined
  for (let w = g.W - 28; w > 120 && !best; w *= 0.97) {
    for (const x0 of [14, g.W - 14 - w]) {
      const p = put(id, { x: x0, w, bottom: 0, h: 9999, of: 'end', mirror }), at = lowest(p)
      if (at <= most && (!best || at < best.mat)) best = { p, mat: at }
    }
  }
  const { p, mat } = best ?? { p: put(id, { x: 14, w: 120, bottom: 0, h: 9999, of: 'end', mirror }), mat: most }
  // what is left over goes above her and below her
  const to = mat + Math.max(0, like - mat) * 0.6
  return { p: { ...p, T: p.T + to }, mat: matOf({ ...p, T: p.T + to }) }
}

/** The thing to fetch: the words stand on a line, and the line runs into the enlarged picture. */
function One({ g, need, place, items, y0, y1, gone, onGone }: { g: Geo; need: Need; place: Place; items: PlayItem[]; y0: number; y1: number; gone: boolean; onGone: (gone: boolean) => void }) {
  const id = cutOf(need, items), cut = CUTS[id], k = g.k
  const a = cut.turn ? [1 - cut.area[2], cut.area[1], 1 - cut.area[0], cut.area[3]] as const : cut.area, spot = cut.turn ? [1 - cut.at[0], cut.at[1]] : cut.at
  let h = Math.min(128 * k, y1 - y0), w = detailWidth(a, h)
  if (w > g.W * 0.48) { w = g.W * 0.48; h = (w * (a[3] - a[1])) / (a[2] - a[0]) }
  // the word under the line needs its room too
  const x = g.W - g.m - w, bottom = Math.max(y0 + h * 0.96, Math.min((y0 + y1 + h) / 2, y1 - 29 * k + h * (1 - (spot[1] - a[1]) / (a[3] - a[1])))), at: [number, number] = [x + ((spot[0] - a[0]) / (a[2] - a[0])) * w, bottom - h + ((spot[1] - a[1]) / (a[3] - a[1])) * h]
  const say = fetch(need, place, items.some((i) => i.ex.need === need && i.ex.pair)), hang = (lines: string[]) => tie(g, { at, say: lines, dir: 'left', clear: x - 6, size: g.how })
  const one = hang([say.join(' ')]), t = one.size === g.how ? one : hang(say)
  return (
    <>
      <Detail id={pictureOf(id, place === 'bed')} area={a} x={x} bottom={bottom} h={h} mirror={cut.turn} dim={gone} />
      <div className="transition-opacity duration-200" style={{ opacity: gone ? 0.35 : 1 }}>
        <svg className="pointer-events-none absolute inset-0 overflow-visible" width={g.W} height={g.H} aria-hidden><Thread d={t.d} /></svg>
        <p className="absolute leading-[1.16] whitespace-nowrap" style={{ ...t.style, fontSize: t.size }}><Broken lines={t.lines} /></p>
      </div>
      <div className="absolute" style={{ left: g.m, top: at[1] - 4, fontSize: g.sm }}><Word data-need={need} on={gone || undefined} onClick={() => onGone(!gone)}>Without</Word></div>
    </>
  )
}

/** More than one: a row of small pictures, a tap takes one out. */
function Several({ g, needs, y0, y1, missing, onGone }: { g: Geo; needs: Need[]; y0: number; y1: number; missing: Need[]; onGone: (n: Need, gone: boolean) => void }) {
  const gap = 12 * g.k, w = (g.W - 2 * g.m - gap * (Math.max(needs.length, 3) - 1)) / Math.max(needs.length, 3), h = Math.min(w * 0.8, y1 - y0 - 42)
  return needs.map((n, i) => {
    const id = cutOf(n), cut = CUTS[id], [cx, cy] = cut.at, half = (0.2 * w) / h, a = [Math.max(0, Math.min(1 - 2 * half, cx - half)), Math.max(0, Math.min(0.6, cy - 0.2)), 0, 0], area = [a[0], a[1], a[0] + 2 * half, a[1] + 0.4] as const, gone = missing.includes(n), x = g.m + i * (w + gap)
    return (
      <div key={n}>
        <Detail id={id} area={area} x={x} bottom={y0 + h} h={h} dim={gone} />
        <div className="absolute" style={{ left: x, top: y0 + h, fontSize: g.sm }}><Word data-need={n} on={!gone} onClick={() => onGone(n, !gone)}>{THING[n]}</Word></div>
      </div>
    )
  })
}

/** The exercise whose picture shows the thing: the one of today, or the one that shows it best. */
const cutOf = (n: Need, items: PlayItem[] = []) => items.find((i) => i.ex.need === n && CUTS[i.ex.id])?.ex.id ?? SHOWS[n]
