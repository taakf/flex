/** Local calendar date as 2026-12-22. Before 04:00 it still counts as the day before, so a late session is not lost. */
export function dayKey(t = new Date()): string {
  const d = new Date(t.getTime())
  if (d.getHours() < 4) d.setDate(d.getDate() - 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const noon = (key: string) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d, 12) }

export const daysBetween = (a: string, b: string) => Math.round((noon(b).getTime() - noon(a).getTime()) / 86_400_000)

export function addDays(key: string, n: number): string {
  const d = noon(key)
  d.setDate(d.getDate() + n)
  return dayKey(d)
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
/** A day in everyday words: Tuesday, or 19 January when it is more than a week away. */
export function dayName(key: string, from: string): string {
  const d = noon(key)
  return Math.abs(daysBetween(from, key)) <= 7 ? DAYS[d.getDay()] : `${d.getDate()} ${MONTHS[d.getMonth()]}`
}

/** A date to compare with others: 19 January, and the year when it is not this one. `day`: Tue 19 January */
export const dateName = (key: string, from: string, day = false) => { const [y, m, d] = key.split('-').map(Number); return `${day ? `${DAYS[noon(key).getDay()].slice(0, 3)} ` : ''}${d} ${MONTHS[m - 1]}${key.slice(0, 4) === from.slice(0, 4) ? '' : ` ${y}`}` }

/** Wednesday, 30 December */
export const fullDay = (key: string) => { const d = noon(key); return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}` }
/** December, and with its year when it is asked for: 2026-12 */
export const monthName = (month: string, year = false) => `${MONTHS[Number(month.slice(5, 7)) - 1]}${year ? ` ${month.slice(0, 4)}` : ''}`

/** Monday to Sunday of the week this day is in. */
export function week(key: string): string[] {
  const back = (noon(key).getDay() + 6) % 7
  return Array.from({ length: 7 }, (_, i) => addDays(key, i - back))
}

/** The back should not be rounded deeply in the first two hours after sleep. Nobody is asked when they got up: until ten it counts as early. */
export const isMorning = (t = new Date()) => t.getHours() >= 4 && t.getHours() < 10