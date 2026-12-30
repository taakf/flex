import { useEffect, useState, useSyncExternalStore } from 'react'
import type { Foot, Marks, Pose } from '@/engine/photo'

/* The photos, kept on this phone and nowhere else: what is known about them, and apart from that the pictures, which are only read when they are seen. */

export interface Photo { id: string; pose: Pose; foot?: Foot; /** the day it was taken */ d: string; t: number; thumb: string; marks?: Marks }
/** What is compared with each other: the same position, and the same foot. */
export const keyOf = (p: { pose: Pose; foot?: Foot }) => (p.foot ? `${p.pose}-${p.foot}` : p.pose)

const NAME = 'flex-photos'
let base: Promise<IDBDatabase> | undefined
const open = () => (base ??= new Promise<IDBDatabase>((yes, no) => {
  const r = indexedDB.open(NAME, 1)
  r.onupgradeneeded = () => { r.result.createObjectStore('about', { keyPath: 'id' }); r.result.createObjectStore('picture') }
  r.onsuccess = () => { r.result.onclose = () => { base = undefined }; yes(r.result) }
  r.onerror = () => no(r.error)
}).catch((e: unknown) => { base = undefined; throw e }))

/** One go at the shelf: it counts when all of it is written. */
async function shelf<T>(mode: IDBTransactionMode, f: (about: IDBObjectStore, picture: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const b = await open()
  return new Promise((yes, no) => {
    const t = b.transaction(['about', 'picture'], mode), r = f(t.objectStore('about'), t.objectStore('picture'))
    t.oncomplete = () => yes(r ? r.result : undefined)
    t.onerror = t.onabort = () => no(t.error)
  })
}

let all: Photo[] | undefined
const NONE: Photo[] = []
const listeners = new Set<() => void>()
const tell = (next: Photo[]) => { all = next.toSorted((a, b) => a.t - b.t); listeners.forEach((l) => l()) }
let reading: Promise<void> | undefined
export const readAlbum = () => (reading ??= shelf<Photo[]>('readonly', (a) => a.getAll() as IDBRequest<Photo[]>).then((x) => tell(x ?? []), () => { /* once more the next time, or all of them would seem gone */ reading = undefined; tell(all ?? []) }))

/** Is there not a single one? */
export const albumEmpty = () => readAlbum().then(() => !all?.length)

/** All photos, the oldest first; nothing before they are read. */
export function useAlbum(): Photo[] | undefined {
  useEffect(() => { void readAlbum() }, [])
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => all)
}
/** The very first one of this position: the frame of the camera shows it, so that every later one is taken like it. The newest one would let them drift, a little further every time. */
export const firstOf = (key: string) => (all ?? NONE).find((p) => keyOf(p) === key)

/** The newest one of a day counts: whoever takes it once more did not like the one before. Throws when the phone has no room for it. */
export async function keepPhoto(p: Omit<Photo, 'id'>, data: ArrayBuffer): Promise<Photo> {
  await readAlbum()
  const x: Photo = { ...p, id: `${p.t}-${keyOf(p)}` }
  const old = (all ?? []).filter((o) => o.id !== x.id && o.d === x.d && keyOf(o) === keyOf(x)).map((o) => o.id)
  await shelf('readwrite', (a, b) => { a.put(x); b.put(data, x.id); for (const id of old) { a.delete(id); b.delete(id) } })
  tell([...(all ?? []).filter((o) => o.id !== x.id && !old.includes(o.id)), x])
  old.forEach(forget)
  return x
}
export function markPhoto(id: string, marks: Marks) {
  const p = all?.find((x) => x.id === id)
  if (!p) return
  const x = { ...p, marks }
  tell(all!.map((o) => (o.id === id ? x : o)))
  // no room for them: then they are not shown either, or they would be gone after the next start
  void shelf('readwrite', (a) => { a.put(x) }).catch(() => { tell((all ?? []).map((o) => (o === x ? p : o))) })
}
export async function dropPhoto(id: string) {
  await shelf('readwrite', (a, b) => { a.delete(id); b.delete(id) })
  tell((all ?? []).filter((o) => o.id !== id))
  forget(id)
}

/** The large pictures that are open, and by how many places they are shown. */
const urls = new Map<string, { url: Promise<string>; n: number }>()
/** So many that nobody shows any more stay open: the way back to them does not begin with the small one. */
const IDLE = 6
function forget(id: string) {
  const u = urls.get(id)
  urls.delete(id)
  if (u) void u.url.then((x) => URL.revokeObjectURL(x), () => {})
}
export async function pictureData(id: string): Promise<Blob> {
  const data = await shelf<ArrayBuffer>('readonly', (_, b) => b.get(id) as IDBRequest<ArrayBuffer>)
  if (!data) throw new Error('gone')
  return new Blob([data], { type: 'image/jpeg' })
}
function hold(id: string) {
  let u = urls.get(id)
  if (!u) {
    const x = u = { url: pictureData(id).then((b) => URL.createObjectURL(b)), n: 0 }
    urls.set(id, x)
    x.url.catch(() => { if (urls.get(id) === x) urls.delete(id) })
  }
  u.n++
  return u
}
function letGo(id: string, u: { n: number }) {
  u.n--
  const is = urls.get(id)
  if (u.n || is !== u) return
  // last in the row: the ones that were left first go first
  urls.delete(id)
  urls.set(id, is)
  for (const [k] of [...urls].filter(([, x]) => !x.n).slice(0, -IDLE)) forget(k)
}
/** Its address for an <img>; the small one until it is there. */
export function usePicture(p: Photo | undefined): string | undefined {
  const [got, setGot] = useState<{ id: string; url: string }>(), id = p?.id
  useEffect(() => {
    if (!id) return
    let here = true
    const u = hold(id)
    void u.url.then((url) => { if (here) setGot({ id, url }) }, () => {})
    return () => { here = false; letGo(id, u) }
  }, [id])
  return got && got.id === id ? got.url : p?.thumb
}
