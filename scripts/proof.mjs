// Writes the lists of docs/PROGRAM.md from the program itself: what is in each session, the ladders, and what stands
// behind every exercise. Each list goes between its two marks. Run: npm run proof
import { readFileSync, writeFileSync } from 'node:fs'
import { ALL, EX } from '../src/engine/exercises.ts'
import { GOALS, SESSIONS, TRACKS } from '../src/engine/program.ts'
import { PROOF, SOURCES } from '../src/engine/proof.ts'

const name = (id) => EX[id].name
const low = (id) => name(id)[0].toLowerCase() + name(id).slice(1)
const steps = (t) => t.levels.map((l) => name(l.ex)).join(' → ')

// from the first day on: every slot whose first picture asks for nothing
const days = SESSIONS.map((s) => {
  const list = s.slots.filter((x) => !x.from && !TRACKS[x.tracks[0]].levels[0].needs).map((x) => TRACKS[x.tracks[0]].levels[0].ex)
  return `**${s.title} day:** ${list.map(low).join(', ')}.`
}).join('\n\n')

const others = Object.values(TRACKS).filter((t) => !GOALS.includes(t.id))
const ladders = ['| Goal | Pictures |', '|---|---|', ...GOALS.map((g) => `| ${TRACKS[g].title} | ${steps(TRACKS[g])} |`), '',
  '| Helps with | Pictures |', '|---|---|', ...others.map((t) => `| ${t.goal[0].toUpperCase()}${t.goal.slice(1)} | ${steps(t)} |`)].join('\n')

const says = { trial: 'Study of this exercise', near: 'Study of almost the same exercise', measured: 'Measured in the muscle', coaches: 'Coaches' }
const count = (by) => ALL.filter((e) => PROOF[e.id].by === by).length
const proof = [
  `${ALL.length} exercises: ${count('trial')} were tested in a study of weeks, ${count('near')} in a study of almost the same exercise, ${count('measured')} were measured in the muscle, ${count('coaches')} rest on at least two coaches who work independently of each other.`,
  '', '| Exercise | What stands behind it | Who |', '|---|---|---|',
  ...ALL.map((e) => { const p = PROOF[e.id]; return `| ${e.name} | ${says[p.by]} | ${p.from.map((id) => `[${SOURCES[id][0]}](${SOURCES[id][1]})`).join(', ')} |` }),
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