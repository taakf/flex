// Serves the built app for the simulated iPhone.
//   http://localhost:4173/flex/ : until /__stop is opened. From then on the phone has no "internet".
//   http://localhost:4174/flex/ : the version before, until /__next is opened. From then on the new one, like on the day of a new version.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
const dist = process.argv[2] ?? 'dist', before = process.argv[3]
const kinds = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' }
function serve(port, first) {
  let asked = 0, root = first
  const server = createServer(async (q, a) => {
    const path = decodeURIComponent(new URL(q.url, 'http://x').pathname)
    if (path === '/__stop') { a.end('stopped'); console.log(port, 'stopped after', asked, 'files'); server.closeAllConnections?.(); server.close(); return }
    if (path === '/__next') { root = dist; a.end('the new version is there'); console.log(port, 'new version after', asked, 'files'); return }
    asked++
    try {
      const f = path.replace(/^\/flex\/?/, '') || 'index.html'
      const data = await readFile(join(root, normalize(f)))
      a.writeHead(200, { 'content-type': kinds[extname(f)] ?? 'application/octet-stream', 'cache-control': port === 4173 ? 'no-cache' : 'max-age=600' }); a.end(data)
    } catch { a.writeHead(404); a.end() }
  })
  server.listen(port, () => console.log(port, 'ready'))
}
serve(4173, dist)
if (before) serve(4174, before)
