// Gives every exercise picture a short fingerprint, so a changed picture gets a new address and phones fetch it again.
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'

const dir = new URL('../public/ex/', import.meta.url)
const out = {}
for (const f of readdirSync(dir).filter((x) => /^[a-z0-9]+\.webp$/.test(x)).sort()) {
  const id = f.slice(0, -5)
  const h = createHash('sha1')
  for (const k of ['', '-warm', '-hot', '-s']) h.update(readFileSync(new URL(`${id}${k}.webp`, dir)))
  out[id] = h.digest('hex').slice(0, 7)
}
writeFileSync(new URL('../src/stage/versions.json', import.meta.url), `${JSON.stringify(out, null, 1)}\n`)
console.log(`${Object.keys(out).length} pictures`)