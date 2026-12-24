import { useState } from 'react'
import { levelOf, nextRung, question, rungOf, trains, type Question } from '@/engine/plan'
import { EX } from '@/engine/exercises'
import { GOALS, TRACKS } from '@/engine/program'
import type { State } from '@/engine/types'
import { fit, lift, put, tall, useGeo, widthOf } from '@/look/geo'
import { Broken, Door, Line, Title, Word } from '@/look/bits'
import { Page } from '@/look/Page'
import { Pic, Turn } from '@/look/Her'
import { metaOf } from '@/stage/figure'
import { asFirst } from '@/look/hang'
import { Rows, trackOf } from './Progress'

/* One goal: all its pictures from the first to the last. A tap shows one large. Only the very next one can be taken, and the one before. */

interface Props {
  state: State
  goal: string
  onBack: () => void
  onNext: (q: Question) => void
  onLevel: (track: string, lv: number) => void
}

export function Ladder({ state, goal, onBack, onNext, onLevel }: Props) {
  const g = useGeo(), k = g.k, o = GOALS.find((x) => x.id === goal)!, tracks = [...o.way, ...o.help]
  const mine = trackOf(state, goal)
  const [at, setAt] = useState({ track: mine, lv: levelOf(state, mine) })
  const [leafed, setLeafed] = useState(false)
  const [turned, setTurned] = useState(false)
  const head = fit(o.title, { width: g.W - 2 * g.m, size: g.lg, voice: 'cut' }), ph = g.small ? 164 : 230 * k, y = g.st + g.lg * (1 + (head.lines.length - 1) * 0.97) + 2 + ph, top = y + (g.small ? 6 : 12 * k)
  const count = tracks.reduce((n, t) => n + TRACKS[t].levels.length, 0), rh = Math.max(46, Math.min(58, (g.H - g.low - top - 6) / count))
  const shown = EX[TRACKS[at.track].levels[at.lv].ex], side = turned && !!metaOf(shown.id)?.b
  const b = Math.max(0, (rh - 44) / 2) + lift(g.sm), page = tall(g, top + count * rh + (tracks.length - 1) * (18 * k + g.sm * 1.2 + 2) + 14 + g.low)

  return (
    <Page g={page} name="ladder" floor={page.H - g.low} quick={leafed} hero={put(shown.id, { x: 14, w: g.W - 28, bottom: y, h: ph - (g.small ? 4 : 12 * k), of: side ? 'side' : 'end', mirror: asFirst(shown) })} data-goal={goal} data-ex={shown.id}>
      <Title g={g} lines={head.lines} />
      {metaOf(shown.id)?.b && <Turn x={0} y={y - ph + 6} w={g.W} h={ph - 6} k={k} right={g.m} onClick={() => { setLeafed(true); setTurned(!turned) }} />}
      <Rows top={top} bottom={g.low} read={g.read}>
        {tracks.map((t, n) => {
          const { levels, title } = TRACKS[t], now = trains(state, t) ? levelOf(state, t) : -1, q = now < 0 ? undefined : question(state, t), next = now < 0 ? 0 : nextRung(state, t), more = rungOf(state, t) - levelOf(state, t), top_ = !!levels.at(-1)!.higher && now === levels.length - 1
          const first = now < 0 || (next !== undefined && !q) ? (levels[next!]?.needs ?? []).find(([x, lv]) => levelOf(state, x) < lv) : undefined
          return (
            <div key={t} data-track={t}>
              {n > 0 && <p className="text-quiet" style={{ paddingLeft: g.m, paddingTop: 18 * k, paddingBottom: 2, fontSize: g.sm, lineHeight: 1.2 }}>{o.help.includes(t) ? `${title}, a helper` : title}</p>}
              {levels.map((l, i) => {
                const ex = EX[l.ex], sel = at.track === t && at.lv === i, here = i === now, name = l.step ?? ex.name, wait = i === next && !here && !q && first ? after(first) : ''
                // what stands on the right, and what is left for the name
                const signs = here ? [!top_ && 'Now', more > 0 && 'Lower', top_ && q && 'Higher'] : [i === now - 1 && !more && 'Easier', i === next && q && 'Next']
                const room = g.W - 2 * g.m - 100 * k - signs.reduce((x, w) => (w ? x + Math.max(44, widthOf(w) * g.sm) + 16 * k : x), 0)
                const lines = here && more > 0 ? [name, `${more + 1} layers`] : widthOf(name) * g.sm > room ? fit(name, { width: room, size: g.sm }).lines : [name], size = Math.min(g.sm, room / Math.max(...lines.map((x) => widthOf(x))))
                return (
                  <div key={l.ex} className={`relative ${here ? 'bg-field' : ''}`} style={{ height: rh }}>
                    <button data-rung={i} aria-pressed={sel} className="press absolute inset-0 w-full" onClick={() => { setLeafed(true); setTurned(false); setAt({ track: t, lv: i }) }}>
                      <Pic p={put(l.ex, { x: g.m, w: 84 * k, bottom: rh - 2, h: rh - 5, of: 'mat', mirror: asFirst(ex) })} tiny />
                      <Line as="span" b={b - (lines.length - 1) * size * 0.56} size={size} left={g.m + 100 * k} lh={1.12} quiet={!(i <= now || sel)}><Broken lines={lines} /></Line>
                    </button>
                    <div className="absolute flex" style={{ right: g.m, top: Math.max(0, (rh - 44) / 2), gap: 20 * k, fontSize: g.sm }}>
                      {here && !top_ && <span className="leading-[44px] text-quiet">Now</span>}
                      {here && more > 0 && <Word data-do="lower" onClick={() => onLevel(t, rungOf(state, t) - 1)}>Lower</Word>}
                      {here && top_ && q && <Word data-do="next" onClick={() => onNext(q)}>Higher</Word>}
                      {i === now - 1 && !more && <Word data-do="lower" onClick={() => { onLevel(t, i); setLeafed(true); setAt({ track: t, lv: i }) }}>Easier</Word>}
                      {i === next && !here && q && <Word data-do="next" onClick={() => onNext(q)}>Next</Word>}
                      {wait && (g.m + 100 * k + widthOf(name + wait + 'After  ') * g.sm + 12 * k < g.W - g.m ? <span className="leading-[44px] text-quiet">After {wait}</span>
                        : <span className="text-right leading-[1.15] whitespace-nowrap text-quiet" style={{ paddingTop: 22 - g.sm * 1.15 }}>After<br />{wait}</span>)}
                    </div>
                  </div>
                )
              })}
            </div>
          )
        })}
        <div style={{ height: 14 }} />
      </Rows>
      <Door g={page} label="Back" onClick={onBack} />
    </Page>
  )
}

/** What has to be reached first, in as few words as possible. */
const after = ([track, lv]: [string, number]) => { const l = TRACKS[track].levels[lv]; return (l.step ?? EX[l.ex].name).toLowerCase() }
