// Writes the lists of docs/PROGRAM.md from the program itself: what is in each session, the ladders, and what stands
// behind every exercise. Each list goes between its two marks. Run: npm run proof
import { readFileSync, writeFileSync } from 'node:fs'
import { ALL, EX } from '../src/engine/exercises.ts'
import { ALSO, GOALS, SESSIONS, TRACKS } from '../src/engine/program.ts'
import { PROOF, SOURCES } from '../src/engine/proof.ts'

const name = (id) => EX[id].name
const steps = (t) => t.levels.map((l) => l.step ?? name(l.ex)).join(' → ')
const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n')

// every place in the two sessions, in the order they are done, with sets and seconds in the four stages
// a place that only comes later begins with the step it waits for
const firstOf = (slot) => TRACKS[slot.track].levels[slot.from?.[0] === slot.track ? slot.from[1] : slot.from ? (slot.most ?? 0) : 0]
const dose = (slot, stage, between) => {
  if (!slot.sets[stage]) return '–'
  const first = firstOf(slot)
  const seconds = first.grow ? first.grow[Math.min(stage, first.grow.length - 1)] : (between && slot.step) || (slot.seconds?.[stage] ?? 60)
  return `${first.sets ?? slot.sets[between && slot.keep ? 1 : stage]} × ${seconds}`
}
const days = SESSIONS.map((s) => {
  const rows = s.slots.filter((x) => !TRACKS[x.track].extra).map((x) => {
    const track = TRACKS[x.track], first = firstOf(x)
    const each = EX[first.ex].sides ? ' each side' : ''
    return [`${name(first.ex)}${each}${first.needs || x.from ? ', joins later' : ''}`, track.goal, dose(x, 0), dose(x, 1), dose(x, 2, true), dose(x, 2)]
  })
  return `**${s.title} day**, sets × seconds\n\n${table(['In this order', 'For', 'Sessions 1 to 3', '4 to 10', '11 to 14', 'From 15 on'], rows)}`
}).join('\n\n')

const up = (x) => x[0].toUpperCase() + x.slice(1)
const ladders = [
  table(['Goal', 'Pictures'], GOALS.flatMap((g) => g.way.map((k) => [g.way.length > 1 ? `${g.title}: ${TRACKS[k].title.toLowerCase()}` : g.title, steps(TRACKS[k])]))),
  table(['Helps with', 'Pictures'], GOALS.flatMap((g) => g.help).map((k) => [`${up(TRACKS[k].goal)}: ${TRACKS[k].title.toLowerCase()}`, steps(TRACKS[k])])),
  `**${ALSO.title}**, only for somebody who adds them by hand\n\n${table(['Ladder', 'Pictures'], ALSO.way.map((k) => [TRACKS[k].title, steps(TRACKS[k])]))}`,
].join('\n\n')

const without = ALL.filter((e) => !PROOF[e.id]).map((e) => e.id)
if (without.length) throw new Error(`nothing stands behind: ${without.join(', ')}`)
const says = { trial: 'Study of this exercise', near: 'Study of almost the same exercise', measured: 'Position measured', coaches: 'Coaches', own: 'Not proven' }
// the steps of a split share one name: say which one it is
const step = Object.fromEntries(Object.values(TRACKS).flatMap((t) => t.levels.filter((l) => l.step).map((l) => [l.ex, l.step])))
const called = (e) => (step[e.id] && ALL.filter((x) => x.name === e.name).length > 1 ? `${e.name}: ${step[e.id][0].toLowerCase()}${step[e.id].slice(1)}` : e.id.endsWith('blocks') && !e.name.includes('blocks') ? `${e.name}, on blocks` : e.name)
const count = (by) => ALL.filter((e) => PROOF[e.id].by === by).length
const proof = [
  `${ALL.length} exercises: ${count('trial')} were tested in a study of weeks, ${count('near')} in a study of almost the same exercise, for ${count('measured')} somebody measured what the position does to the body, and ${count('coaches')} rest on at least two coaches who work independently of each other. A study does not make an exercise the fastest one: none of them went as far as a full split. The one exception is offered only to somebody who has it at home anyway: ${ALL.filter((e) => PROOF[e.id].by === 'own').map((e) => `${e.name.toLowerCase()}. ${PROOF[e.id].note}`).join(' ')}`,
  '',
  ALL.filter((e) => PROOF[e.id].note && PROOF[e.id].by !== 'own').map((e) => `**${e.name}.** ${PROOF[e.id].note}`).join(' '),
  '',
  table(['Exercise', 'What stands behind it', 'Who'], ALL.map((e) => { const p = PROOF[e.id]; return [called(e), says[p.by], p.from.map((id) => `[${SOURCES[id][0]}](${SOURCES[id][1]})`).join(', ')] })),
].join('\n')

const file = process.argv[2] ?? 'docs/PROGRAM.md'
let doc = readFileSync(file, 'utf8')
for (const [mark, text] of Object.entries({ days, ladders, proof })) {
  const [a, b] = [`<!-- ${mark} -->`, `<!-- /${mark} -->`]
  if (!doc.includes(a) || !doc.includes(b)) throw new Error(`${file}: the marks for "${mark}" are missing`)
  doc = doc.slice(0, doc.indexOf(a) + a.length) + '\n' + text + '\n' + doc.slice(doc.indexOf(b))
}
writeFileSync(file, doc)
console.log(proof.split('\n')[0])
