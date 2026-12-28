// Serves the built app for the simulated iPhone.
//   http://localhost:4173/flex/ : until /__stop is opened. From then on the phone has no "internet".
//   http://localhost:4174/flex/ : the version before, until /__next is opened. From then on the new one, like on the day of a new version.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
const dist = process.argv[2] ?? 'dist', before = process.argv[3]
// what the page does and when, for the first seconds of a visit: every fetch, every picture taken apart, every long pause of the page
const t0 = Date.now(), at = () => ((Date.now() - t0) / 1000).toFixed(2).padStart(7)
const LISTEN = `<script>(() => {
  const say = (x) => { try { navigator.sendBeacon('/__log', performance.now().toFixed(0) + ' ' + x) } catch {} }
  say('page ' + (navigator.serviceWorker?.controller ? 'with' : 'without') + ' worker')
  const f = window.fetch; window.fetch = async (...a) => { const u = String(a[0]?.url ?? a[0]).split('/').slice(-2).join('/'), t = performance.now(); if (/film|voice/.test(u)) return f(...a); say('fetch ' + u); try { const r = await f(...a); say('got   ' + u + ' ' + (performance.now() - t).toFixed(0) + ' ms'); return r } catch (e) { say('FAIL  ' + u + ' ' + e); throw e } }
  const c = window.createImageBitmap; if (c) window.createImageBitmap = async (...a) => { const t = performance.now(), n = a[0]?.size; try { const r = await c(...a); say('taken apart ' + n + ' bytes in ' + (performance.now() - t).toFixed(0) + ' ms'); return r } catch (e) { say('NOT taken apart ' + n + ' ' + e); throw e } }
  let last = performance.now(), n = 0, sum = 0; const tick = () => { const t = performance.now(); n++; sum += t - last; if (t - last > 700) say('nothing moved for ' + (t - last).toFixed(0) + ' ms'); if (n % 120 === 0) { say('120 pictures in ' + sum.toFixed(0) + ' ms'); sum = 0 } last = t; if (t < 180000) requestAnimationFrame(tick) }; requestAnimationFrame(tick)
  navigator.serviceWorker?.addEventListener('controllerchange', () => say('worker takes over'))
  // does the phone unpack the films? what goes into its decoder, and what comes out
  const D = window.VideoDecoder; say('decoder: ' + typeof D)
  if (D) window.VideoDecoder = class extends D {
    constructor(o) { let n = 0; super({ output: (f) => { if (++n < 3 || n % 60 === 0) say('film picture ' + n + ' out, ' + f.codedWidth + ' x ' + f.codedHeight); o.output(f) }, error: (e) => { say('decoder failed: ' + e); o.error(e) } }) }
    configure(c) { D.isConfigSupported(c).then((r) => say('film ' + c.codec + ' possible: ' + r.supported), (e) => say('film ' + c.codec + ' ' + e)); super.configure(c) }
    decode(c) { this.given = (this.given ?? 0) + 1; if (this.given < 3 || this.given % 60 === 0) say('film picture ' + this.given + ' in, ' + c.type + ' ' + c.byteLength); super.decode(c) }
  }
})()</script>`
const kinds = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' }
function serve(port, first) {
  let asked = 0, root = first
  const server = createServer(async (q, a) => {
    const path = decodeURIComponent(new URL(q.url, 'http://x').pathname)
    if (path === '/__stop') { a.end('stopped'); console.log(port, 'stopped after', asked, 'files'); server.closeAllConnections?.(); server.close(); return }
    if (path === '/__next') { root = dist; a.end('the new version is there'); console.log(port, 'new version after', asked, 'files'); return }
    if (path === '/__log') { let b = ''; q.on('data', (d) => { b += d }); q.on('end', () => { a.writeHead(204); a.end(); console.log(at(), port, b) }); return }
    asked++; if (asked < 400) { console.log(at(), port, 'asked for', path); a.on('close', () => console.log(at(), port, 'sent', path)) }
    try {
      const f = path.replace(/^\/flex\/?/, '') || 'index.html'
      let data = await readFile(join(root, normalize(f)))
      if (f === 'index.html' && port === 4173) data = data.toString().replace('<head>', '<head>' + LISTEN)
      a.writeHead(200, { 'content-type': kinds[extname(f)] ?? 'application/octet-stream', 'cache-control': port === 4173 ? 'no-cache' : 'max-age=600' }); a.end(data)
    } catch { a.writeHead(404); a.end() }
  })
  server.listen(port, () => console.log(port, 'ready'))
}
serve(4173, dist)
if (before) serve(4174, before)
