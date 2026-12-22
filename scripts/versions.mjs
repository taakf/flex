// Gives every exercise picture a short fingerprint, so a changed picture gets a new address and phones fetch it again.
// "4f0c2ab.2" means: two sheets of frames.
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'

const dir = new URL('../public/ex/', import.meta.url)
const all = new Set(readdirSync(dir))
const out = {}
for (const f of [...all].filter((x) => /^[a-z0-9]+\.webp$/.test(x)).sort()) {
  const id = f.slice(0, -5)
  const more = []
  while (all.has(`${id}-${more.length + 2}.webp`)) more.push(`-${more.length + 2}`)
  const h = createHash('sha1')
  for (const k of ['', ...more, '-warm', '-hot', '-s']) h.update(readFileSync(new URL(`${id}${k}.webp`, dir)))
  out[id] = h.digest('hex').slice(0, 7) + (more.length ? `.${more.length + 1}` : '')
}
writeFileSync(new URL('../src/stage/versions.json', import.meta.url), `${JSON.stringify(out, null, 1)}\n`)
console.log(`${Object.keys(out).length} pictures`)