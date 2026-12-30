import type { ReactNode, SVGProps } from 'react'
import { ALargeSmall, ArrowUpRight, Bed, Calendar, Camera as Cam, ChartNoAxesColumn, Check, ChevronDown, ChevronLeft, ChevronRight, Download, House, Info, LayoutGrid, List as Lines, Moon, Pause as Two, Play as Three, Settings as Wheel, SkipBack, SkipForward, SlidersHorizontal, SwitchCamera, Target, Undo2, Upload, Volume2, VolumeX, X, Zap, type LucideIcon } from 'lucide-react'

/* One set of signs: the same line everywhere, as large as the words around it; what plays is filled. */

const sign = (I: LucideIcon, w = 1.75, full = false) => function Sign() { return <I aria-hidden size="1em" strokeWidth={w} {...(full ? { fill: 'currentColor' } : {})} /> }

export const Home = sign(House), Bars = sign(ChartNoAxesColumn, 2), Grid = sign(LayoutGrid), Tune = sign(SlidersHorizontal), Gear = sign(Wheel), Letters = sign(ALargeSmall)
export const Cal = sign(Calendar), Plan = sign(Lines), Bolt = sign(Zap), Aim = sign(Target), Camera = sign(Cam), Ask = sign(Info), Turn = sign(SwitchCamera), Night = sign(Moon), Bunk = sign(Bed), Out = sign(ArrowUpRight)
export const Close = sign(X, 2), Back = sign(ChevronLeft, 2), Go = sign(ChevronRight, 2), Down = sign(ChevronDown, 2), Tick = sign(Check, 2.4), Undo = sign(Undo2)
export const Play = sign(Three, 1.5, true), Pause = sign(Two, 0.5, true), Next = sign(SkipForward), Prev = sign(SkipBack)
export const Loud = sign(Volume2), Mute = sign(VolumeX), Up = sign(Upload), Load = sign(Download)

const Line = ({ w = 1.75, children, ...p }: SVGProps<SVGSVGElement> & { w?: number; children: ReactNode }) => <svg aria-hidden viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" {...p}>{children}</svg>
/** A foot from the side: made long, and pulled up. */
export const Pointed = () => <Line w={3.200}><path d="M3 9.500h8.500c4.200 0 7.300 1.900 9.500 6" /></Line>
export const Flexed = () => <Line w={3.200}><path d="M3 17.500h13a3 3 0 0 0 3-3V6" /></Line>
