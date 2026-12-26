import type { ReactNode } from 'react'
import { daysTrained, exerciseOf, levelOf, wayOf } from '@/engine/plan'
import { EX } from '@/engine/exercises'
import { GOALS } from '@/engine/program'
import type { State } from '@/engine/types'
import { edges, put, rise, useGeo } from '@/look/geo'
import { Door, Line, Title } from '@/look/bits'
import { Page } from '@/look/Page'
import { Pic } from '@/look/Her'
import { asFirst } from '@/look/hang'
import { placeOnPage, takeOff } from '@/look/Hero'

/* Her today on the left, where she wants to go on the right, between them one mark for each step that is left. */

/** The ladder of a goal that one is on: the last one that has begun. */
export const trackOf = (s: State, goal: string) => { const { way } = GOALS.find((x) => x.id === goal)!; return way.findLast((k) => s.tracks[k] && (levelOf(s, k) || s.tracks[k].n)) ?? way[0] }

export function Progress({ state, onBack, onGoal }: { state: State; onBack: () => void; onGoal: (id: string) => void }) {
  const g = useGeo(), k = g.k, days = daysTrained(state)
  // upright the five pages stand in the bar at the bottom; on its side the page scrolls and ends with the way back
  const low = g.read ? g.low : g.tabs
  const top = g.st + g.lg + (days ? (g.small ? 34 : 44 * k) : 14), rh = Math.max(g.small ? 72 : 84, (g.H - low - top - 10) / GOALS.length), w = (106 * g.W) / 393, h = rh - 38, by = rh - 30, y = by - 9 * k
  return (
    <Page g={g} name="progress" floor={g.H - low}>
      <Title g={g} lines={['Progress']} />
      {days > 0 && <Line b={g.st + g.lg + (g.small ? 22 : 26 * k)} size={g.sm} left={g.m} quiet>{days} {days > 1 ? 'days' : 'day'}</Line>}
      <Rows top={top} bottom={low} read={g.read}>
        {GOALS.map((o) => {
          const now = exerciseOf(state, trackOf(state, o.id)), to = EX[o.picture], [reached, all] = wayOf(state, o.id), steps = all - Math.max(reached, 1)
          const a = put(now.id, { x: g.m, w, bottom: by, h, of: 'mat', align: 'left', mirror: asFirst(now) }), b = put(to.id, { x: g.W - g.m - w, w, bottom: by, h, of: 'mat', align: 'right', mirror: asFirst(to) })
          const x0 = edges(a)[1] + 7, x1 = edges(b)[0] - 7
          return (
            <button key={o.id} data-goal={o.id} className="press relative block w-full" style={{ height: rh }} aria-label={`${o.title}, step ${Math.max(reached, 1)} of ${all}`}
              onClick={(e) => { takeOff(placeOnPage(e.currentTarget.querySelector('img'), now.id, a.mirror)); onGoal(o.id) }}>
              <Pic p={a} tiny />
              {steps > 0 && <Pic p={b} tiny dim={0.6} />}
              {steps > 0 && <svg className="absolute inset-0 overflow-visible" width={g.W} height={rh} aria-hidden><path d={`M${x0} ${y}H${x1}${Array.from({ length: steps - 1 }, (_, i) => `M${x0 + ((x1 - x0) / steps) * (i + 1)} ${y - 4}v8`).join('')}`} fill="none" stroke="var(--quiet)" strokeWidth={1.5} /></svg>}
              <Line as="span" b={by + 3 + rise(g.sm)} size={g.sm} left={g.m}>{o.title}</Line>
              <Line as="span" b={by + 3 + rise(g.sm)} size={g.sm} right={g.m} quiet>{steps > 0 ? `Step ${Math.max(reached, 1)} of ${all}` : 'Reached'}</Line>
            </button>
          )
        })}
      </Rows>
      {g.read && <Door g={g} label="Back" onClick={onBack} />}
    </Page>
  )
}

/** The part of a page that scrolls when it is too long. On a phone that lies on its side the whole page does. */
export const Rows = ({ top, bottom, read, children }: { top: number; bottom: number; read: boolean; children: ReactNode }) => (
  <div className={read ? 'absolute inset-x-0' : 'rows absolute inset-x-0'} style={{ top, bottom: read ? undefined : bottom }}>{children}</div>
)
