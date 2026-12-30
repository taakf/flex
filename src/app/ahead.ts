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

/** The plan of each coming day, up to `days` of them, tomorrow first. */
export function comingOf(x: Coming, days = FAR): { d: string; plan: Plan }[] {
  const hour = hourOf(x), list: { d: string; plan: Plan }[] = []
  let s: State = x.state
  // today first: the session that waits, or the one that is due
  if (!x.done) { const p = x.live?.plan ?? plan(s, x.now); if (p.items.length) s = finish(s, p, all(p), x.now) }
  for (let n = 1; n <= days; n++) {
    const d = addDays(x.today, n), when = at(d, hour), p = plan(s, when)
    list.push({ d, plan: p })
    if (p.items.length) s = finish(s, p, all(p), when)
  }
  return list
}

let last: { x: Coming; list: ReturnType<typeof comingOf> } | undefined
/** The same, worked out once for as long as nothing has changed. */
export function ahead(x: Coming): ReturnType<typeof comingOf> {
  const same = last && last.x.state === x.state && last.x.live === x.live && last.x.done === x.done && last.x.today === x.today && last.x.now.getHours() === x.now.getHours()
  if (!same) last = { x, list: comingOf(x) }
  return last!.list
}

/** The split of a session in one word: Front, Middle */
export const wordOf = (session: string) => SESSIONS.find((s) => s.id === session)?.title.split(' ')[0] ?? ''
/** What each day is about: what was trained, and what is due. */
export function wordsOf(x: Coming, due: string | undefined): Record<string, string> {
  const words: Record<string, string> = {}
  for (const e of x.state.log) words[e.d] = wordOf(e.s)
  if (due && !words[x.today]) words[x.today] = wordOf(due)
  for (const { d, plan: p } of ahead(x)) if (p.items.length) words[d] = wordOf(p.session.id)
  return words
}
