import { useEffect, useState } from 'react'
import type { PlayItem } from '@/engine/types'
import { unsaved } from '@/engine/store'
import { her } from '@/stage/women'
import { drawn, mapsOf, photoOf, pictureOf } from '@/ui/photos'

/* Looked at without a word before a session: can it be saved, and are its pictures there? Something is said only when something is really missing. */

/** full: nothing can be saved any more. pictures: no network, and not all of today is on the phone. */
export type Missing = 'full' | 'pictures'

export function useMissing(items: PlayItem[], bed: boolean): Missing | undefined {
  const [lacks, setLacks] = useState(false), ids = [...new Set(items.map((i) => pictureOf(i.ex.id, bed)))].filter(drawn).join(' '), who = her().id
  useEffect(() => {
    let here = true
    const look = async () => {
      // with a network every picture comes by itself
      if (navigator.onLine !== false || typeof caches === 'undefined' || !ids) { setLacks(false); return }
      const c = await caches.open('flex-pictures').catch(() => undefined), all = await Promise.all(ids.split(' ').flatMap((id) => [photoOf(id), mapsOf(id)]).map((u) => c?.match(u, { ignoreVary: true })))
      if (here) setLacks(all.some((x) => !x))
    }
    void look()
    addEventListener('online', look)
    addEventListener('offline', look)
    return () => { here = false; removeEventListener('online', look); removeEventListener('offline', look) }
  }, [ids, who])
  return unsaved() ? 'full' : lacks ? 'pictures' : undefined
}
