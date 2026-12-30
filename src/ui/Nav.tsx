import type { ReactNode } from 'react'
import { Bars, Grid, Home, Tune } from './icons'

/* The four pages, always in the same place. */

export type Tab = 'today' | 'progress' | 'stretches' | 'settings'
const TABS: [Tab, string, ReactNode][] = [['today', 'Today', <Home />], ['progress', 'Progress', <Bars />], ['stretches', 'Stretches', <Grid />], ['settings', 'Settings', <Tune />]]

export const Nav = ({ at, onGo }: { at: Tab; onGo: (t: Tab) => void }) => <nav aria-label="Pages" className="nav">{TABS.map(([id, name, sign]) => <button key={id} type="button" data-tab={id} aria-current={id === at ? 'page' : undefined} className="press" onClick={() => onGo(id)}>{sign}{name}</button>)}</nav>
