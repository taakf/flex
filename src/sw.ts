/// <reference lib="webworker" />
/* Keeps the app on the phone. The app itself is stored as one set per version; pictures are stored once and kept across versions. */
declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: { url: string; revision: string | null }[] }

// each file once: storing the same address twice would fail as a whole
const files = [...new Map(self.__WB_MANIFEST.map((f) => [f.url, f])).values()]
const version = files.map((f) => f.revision ?? f.url).join('').split('').reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7).toString(36)
const APP = `flex-app-${version}`
const PICS = 'flex-pictures'
const root = new URL('./', self.location.href)
// a server may answer with "Vary"; the address alone decides here, otherwise the stored copy is not found
const SAME = { ignoreVary: true }

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(APP)
    // a file with its fingerprint in the name is always the right one: the page has just loaded it, and on a slow line it need not come twice
    await c.addAll(files.map((f) => new Request(new URL(f.url, root), { cache: f.revision ? 'reload' : 'default' })))
    // a page from before this version asks for scripts that are gone: give up now, the browser tries again at the next look
    const page = await (await c.match(new URL('index.html', root), SAME))!.text()
    if ((page.match(/assets\/[\w.-]+/g) ?? []).some((a) => !files.some((f) => f.url === a))) throw new Error('old page')
  })())
})

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    // the version before this one stays: a page that was just opening still asks for its files, and without them the screen stays black
    const before = (await caches.keys()).filter((k) => k.startsWith('flex-app-') && k !== APP)
    for (const k of before.slice(0, -1)) await caches.delete(k)
    await self.clients.claim()
  })())
})

// the page says when: never in the middle of a session
self.addEventListener('message', (e) => { if (e.data === 'now') void self.skipWaiting() })

async function picture(request: Request) {
  const c = await caches.open(PICS)
  const hit = await c.match(request, SAME)
  if (hit) return hit
  const r = await fetch(request).catch(() => null)
  // no internet: on the screen an older drawing is better than none; the download ahead (not an image request) must still fail
  if (!r) return (request.destination === 'image' && /\.webp$/.test(new URL(request.url).pathname) ? await c.match(request, { ...SAME, ignoreSearch: true }) : undefined) ?? Response.error()
  if (!r.ok) return r
  // the whole picture first, then two copies: a half-read answer would keep this worker busy and block the next version
  const body = await r.blob()
  const copy = () => new Response(body, { headers: { 'Content-Type': r.headers.get('Content-Type') ?? 'image/webp' } })
  await c.put(request, copy()).catch(() => { /* storage full: show it anyway */ })
  return copy()
}

self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || u.origin !== root.origin || !u.pathname.startsWith(root.pathname)) return
  // pictures, films, and the recorded voice
  if (['stage/', 'cut/', 'above/', 'women/', 'voice/'].some((p) => u.pathname.startsWith(root.pathname + p))) { e.respondWith(picture(e.request)); return }
  e.respondWith((async () => {
    const c = await caches.open(APP)
    const hit = await c.match(e.request.mode === 'navigate' ? new URL('index.html', root) : e.request, { ...SAME, ignoreSearch: e.request.mode === 'navigate' })
    return hit ?? (await caches.match(e.request, SAME)) ?? fetch(e.request)
  })())
})