// Serves the built app on http://localhost:4173/flex/ until /__stop is opened: from then on the phone has no "internet".
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
const dist = process.argv[2] ?? 'dist'
const kinds = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' }
let asked = 0
const server = createServer(async (q, a) => {
  const path = decodeURIComponent(new URL(q.url, 'http://x').pathname)
  if (path === '/__stop') { a.end('stopped'); console.log('stopped after', asked, 'files'); setTimeout(() => process.exit(0), 300); return }
  asked++
  try {
    const f = path.replace(/^\/flex\/?/, '') || 'index.html'
    const data = await readFile(join(dist, normalize(f)))
    a.writeHead(200, { 'content-type': kinds[extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }); a.end(data)
  } catch { a.writeHead(404); a.end() }
})
server.listen(4173, () => console.log('ready'))