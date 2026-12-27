import type { ReactNode, SVGProps } from 'react'

/* One set of signs: round ends, one strength; what plays is filled. */

const Line = ({ w = 1.9, children, ...p }: SVGProps<SVGSVGElement> & { w?: number; children: ReactNode }) => <svg aria-hidden viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" {...p}>{children}</svg>
const Full = ({ children, ...p }: SVGProps<SVGSVGElement>) => <svg aria-hidden viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" {...p}>{children}</svg>

const next = <><path d="M4.500 6.100v11.800c0 .9 1 1.400 1.700.9l8.600-5.900c.6-.4.6-1.400 0-1.800L6.200 5.200c-.7-.5-1.700 0-1.700.9Z" /><rect x="16.800" y="4.800" width="2.700" height="14.400" rx="1.250" /></>
export const Play = () => <Full><path d="M7 4.700v14.600c0 1 1 1.500 1.800 1l11.300-7.300c.7-.5.7-1.500 0-2L8.800 3.700C8 3.200 7 3.700 7 4.700Z" /></Full>
export const Pause = () => <Full><rect x="5.600" y="4" width="4.600" height="16" rx="1.500" /><rect x="13.800" y="4" width="4.600" height="16" rx="1.500" /></Full>
export const Next = () => <Full>{next}</Full>
export const Prev = () => <Full><g transform="translate(24 0) scale(-1 1)">{next}</g></Full>
export const Close = () => <Line w={2.1}><path d="m6.500 6.500 11 11M17.500 6.500l-11 11" /></Line>
export const Back = () => <Line w={2.2}><path d="m14.500 5.500-6.500 6.500 6.500 6.500" /></Line>
export const Go = () => <Line w={2.1}><path d="m9.500 6 6 6-6 6" /></Line>
export const Tune = () => <Line><path d="M4 8h8.500M18 8h2M4 16h2M11.500 16H20" /><circle cx="15.200" cy="8" r="2.500" /><circle cx="8.800" cy="16" r="2.500" /></Line>
const horn = <path d="M4 9.700v4.600h3.300l4.700 4V5.700l-4.700 4H4Z" fill="currentColor" />
export const Loud = () => <Line>{horn}<path d="M15.500 9.200a4 4 0 0 1 0 5.600M18.200 6.700a7.500 7.500 0 0 1 0 10.600" /></Line>
export const Mute = () => <Line>{horn}<path d="m16 9.700 4.600 4.600M20.600 9.700 16 14.300" /></Line>
export const Speak = () => <Line><path d="M20 11.500c0 4-3.600 7-8 7-1.100 0-2.200-.2-3.200-.6L4.500 19.300l1.200-3.600A6.500 6.500 0 0 1 4 11.500c0-4 3.600-7 8-7s8 3 8 7Z" /><path d="M9.200 11v1M12 9.700v3.600M14.800 11v1" /></Line>
export const Quiet = () => <Line><path d="M7.500 6A8.800 8.800 0 0 1 12 4.500c4.400 0 8 3 8 7 0 1.900-.8 3.600-2.100 4.800M14.600 18.200c-.8.2-1.700.3-2.600.3-1.100 0-2.200-.2-3.200-.6L4.500 19.300l1.200-3.600A6.500 6.500 0 0 1 4 11.500c0-1.200.3-2.400.9-3.400M4 4l16 16" /></Line>
export const Bed = () => <Line><path d="M3.500 18.500V6M3.500 15.500h17M20.500 18.500v-5a3 3 0 0 0-3-3h-7v5" /><circle cx="7" cy="11.500" r="1.700" /></Line>
export const House = () => <Line><path d="M4 11.200 12 4.500l8 6.700M6 9.800v9.200h12V9.800" /></Line>
export const Goal = () => <Line><path d="M3.500 17.500a8.500 8.500 0 0 1 17 0" /><path d="M12 17.500 16.800 11" /><path d="M12 17.500h.01" strokeWidth={3} /></Line>
export const Grid = () => <Line><rect x="4" y="4" width="6.700" height="6.700" rx="2" /><rect x="13.300" y="4" width="6.700" height="6.700" rx="2" /><rect x="4" y="13.300" width="6.700" height="6.700" rx="2" /><rect x="13.300" y="13.300" width="6.700" height="6.700" rx="2" /></Line>
/** How is it done? */
export const Ask = () => <Line w={2.1}><path d="M8.700 9.200a3.300 3.300 0 1 1 5 2.800c-1 .6-1.700 1.200-1.700 2.400" /><path d="M12 18h.01" strokeWidth={2.7} /></Line>
/** A foot from the side: made long, and pulled up. */
export const Pointed = () => <Line w={3.600}><path d="M3 9.500h8.500c4.200 0 7.300 1.900 9.500 6" /></Line>
export const Flexed = () => <Line w={3.600}><path d="M3 17.500h13a3 3 0 0 0 3-3V6" /></Line>
export const Camera = () => <Line><path d="M4 9.300c0-1 .8-1.800 1.800-1.800h1.900l1.200-1.900c.3-.4.700-.6 1.200-.6h3.800c.5 0 .9.200 1.200.600l1.200 1.900h1.900c1 0 1.800.800 1.800 1.800v7.200c0 1-.8 1.800-1.800 1.800H5.800c-1 0-1.800-.8-1.800-1.800Z" /><circle cx="12" cy="12.700" r="3.200" /></Line>
/** The other camera of the phone. */
export const Turn = () => <Line><path d="M5 10.500a7.300 7.300 0 0 1 13-2.300M19 13.500a7.300 7.300 0 0 1-13 2.300" /><path d="M18.300 4.500v4h-4M5.700 19.500v-4h4" /></Line>
export const Send = () => <Line><path d="M12 14.500V4.500M8.300 7.800 12 4.300l3.700 3.500M7.500 11H6.300c-.9 0-1.500.600-1.500 1.500v5.500c0 .9.600 1.500 1.500 1.500h11.400c.9 0 1.500-.6 1.500-1.500v-5.500c0-.9-.6-1.500-1.500-1.500h-1.200" /></Line>
export const Tick = () => <Line w={2.5}><path d="m5 12.700 4.600 4.600L19.300 7.400" /></Line>
/** The sun coming up. */
export const Dawn = () => <Line><path d="M3.500 18.500h17M7 15a5 5 0 0 1 10 0M12 5.500v1.800M5.200 8.700l1.300 1.300M18.800 8.700l-1.300 1.300" /></Line>
