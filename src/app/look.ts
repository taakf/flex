import { createContext, use, useLayoutEffect, useMemo, useSyncExternalStore } from 'react'
import type { Colour, State, Wall } from '@/engine/types'

/* Light or dark, and one of eight colours. What they are made of stands in index.css; here is what was chosen, and what the phone says.
   index.html does the same before the first picture is drawn, so nothing flashes in another colour. */

export const COLOURS: { id: Colour; name: string; dot: string }[] = [
  { id: 'mint', name: 'Mint', dot: '#c9e5e0' },
  { id: 'glacier', name: 'Glacier Blue', dot: '#bed7fa' },
  { id: 'lavender', name: 'Lavender', dot: '#d9cdf5' },
  { id: 'citron', name: 'Citron', dot: '#dde8a8' },
  { id: 'coral', name: 'Soft Coral', dot: '#f6ceb7' },
  { id: 'rose', name: 'Rose', dot: '#ebc4d1' },
  { id: 'sand', name: 'Sand', dot: '#e6d6b8' },
  { id: 'mono', name: 'Monochrome', dot: '#d9dddf' },
]
export const WALLS: { id: Wall; name: string; dot: string; dark?: boolean }[] = [
  { id: 'white', name: 'Studio White', dot: '#f7f8f8' },
  { id: 'graphite', name: 'Graphite', dot: '#1d2021', dark: true },
  { id: 'sand', name: 'Sand', dot: '#efe7da' },
  { id: 'glacier', name: 'Glacier', dot: '#e1eaf2' },
]

const asks = typeof matchMedia === 'undefined' ? undefined : matchMedia('(prefers-color-scheme: dark)')
const usePhone = () => useSyncExternalStore((f) => { asks?.addEventListener('change', f); return () => asks?.removeEventListener('change', f) }, () => !!asks?.matches, () => false)

export interface Look { dark: boolean; night: boolean; colour: Colour; wall?: Wall }
/** `night`: she is in bed and it is late. Then it is dark, whatever was chosen, and no wall is lit. */
export const lookOf = (s: Pick<State, 'theme' | 'colour' | 'wall'>, phone: boolean, night = false): Look => ({ dark: night || (s.theme ? s.theme === 'dark' : phone), night, colour: s.colour ?? 'mint', wall: night ? undefined : s.wall })
/** the page itself while one trains */
export const roomOf = (l: Look) => { const w = WALLS.find((x) => x.id === l.wall); return { dark: w ? !!w.dark : l.dark, wall: w?.id } }

const Here = createContext<Look>({ dark: false, night: false, colour: 'mint' })
export const LookIs = Here.Provider
export const useLook = () => use(Here)

/** The whole page takes on what was chosen, at once. */
export function useApply(s: State, night: boolean): Look {
  const phone = usePhone(), { theme, colour: c, wall } = s, l = useMemo(() => lookOf({ theme, colour: c, wall }, phone, night), [theme, c, wall, phone, night]), { dark, colour } = l
  useLayoutEffect(() => {
    const root = document.documentElement
    root.dataset.theme = dark ? 'dark' : 'light'
    root.dataset.color = colour
    root.toggleAttribute('data-night', night)
    // in Safari the bars of the phone are as light as the page
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', night ? '#000000' : dark ? '#131415' : '#ffffff')
  }, [dark, colour, night])
  return l
}