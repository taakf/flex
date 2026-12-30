import { finish, plan, type Plan } from '@/engine/plan'
import { SESSIONS } from '@/engine/program'
import type { State } from '@/engine/types'
import { addDays } from '@/lib/day'
import type { Flex } from './useFlex'

/* What comes on the next days: the very same program, asked for one day after the other, as if every session were done and every step stayed where it is.
   Nothing is guessed: what would change it is only what one says or does on the way. That is why it is worked out anew each time and never kept. */

/** So many days are shown. Further ahead a step or two will have changed. */
export const FAR = 28

export type Coming = Pick<Flex, 'state' | 'live' | 'done' | 'today' | 'now'>

const all = (p: Plan) => new Set(p.items.map((i) => i.track))
/** At the hour one trains: whoever did so right after getting up will do so tomorrow, too. Before four it is still the day before. */
const hourOf = ({ state, done, now }: Coming) => (done && state.log.at(-1)?.am ? 8 : now.getHours())
const at = (day: string, hour: number) => new Date(`${addDays(day, hour < 4 ? 1 : 0)}T${String(hour).padStart(2, '0')}:00`)

type Days = { d: string; plan: Plan }[]
/** One day after the other, tomorrow first, for as long as somebody asks. */
function* walk(x: Coming): Generator<Days[number], void> {
  const hour = hourOf(x)
  let s: State = x.state
  // today first: the session that waits, or the one that is due
  if (!x.done) { const p = x.live?.plan ?? plan(s, x.now); if (p.items.length) s = finish(s, p, all(p), x.now) }
  for (let n = 1; n <= FAR; n++) {
    const d = addDays(x.today, n), when = at(d, hour), p = plan(s, when)
    yield { d, plan: p }
    if (p.items.length) s = finish(s, p, all(p), when)
  }
}

let last: { x: Coming; list: Days; more: ReturnType<typeof walk> } | undefined
/** The plan of the next `days` days. Each is worked out once for as long as nothing has changed, and none that nobody looks at. */
export function ahead(x: Coming, days = FAR): Days {
  if (!last || last.x.state !== x.state || last.x.live !== x.live || last.x.done !== x.done || last.x.today !== x.today || last.x.now.getHours() !== x.now.getHours()) last = { x, list: [], more: walk(x) }
  while (last.list.length < days) { const { value } = last.more.next(); if (!value) break; last.list.push(value) }
  return last.list.slice(0, days)
}

/** The split of a session in one word: Front, Middle */
export const wordOf = (session: string) => SESSIONS.find((s) => s.id === session)?.title.split(' ')[0] ?? ''
/** What each day is about: what was trained, and what is due. */
export function wordsOf(x: Coming, due: string | undefined, days = FAR): Record<string, string> {
  const words: Record<string, string> = {}
  for (const e of x.state.log) words[e.d] = wordOf(e.s)
  if (due && !words[x.today]) words[x.today] = wordOf(due)
  for (const { d, plan: p } of ahead(x, days)) if (p.items.length) words[d] = wordOf(p.session.id)
  return words
}
