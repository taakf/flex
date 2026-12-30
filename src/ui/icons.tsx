import { ALargeSmall, ArrowUpRight, Bed, Calendar, Camera as Cam, ChartNoAxesColumn, Check, ChevronDown, ChevronLeft, ChevronRight, Download, House, Info, LayoutGrid, List as Lines, Moon, Pause as Two, Play as Three, Settings as Wheel, SkipBack, SkipForward, SlidersHorizontal, SwitchCamera, Target, Undo2, Upload, Volume2, VolumeX, X, Zap, type LucideIcon } from 'lucide-react'

/* One set of signs: the same line everywhere, as large as the words around it; what plays is filled. */

const sign = (I: LucideIcon, w = 1.75, full = false) => function Sign() { return <I aria-hidden size="1em" strokeWidth={w} {...(full ? { fill: 'currentColor' } : {})} /> }

export const Home = sign(House), Bars = sign(ChartNoAxesColumn, 2), Grid = sign(LayoutGrid), Tune = sign(SlidersHorizontal), Gear = sign(Wheel), Letters = sign(ALargeSmall)
export const Cal = sign(Calendar), Plan = sign(Lines), Bolt = sign(Zap), Aim = sign(Target), Camera = sign(Cam), Ask = sign(Info), Turn = sign(SwitchCamera), Night = sign(Moon), Bunk = sign(Bed), Out = sign(ArrowUpRight)
export const Close = sign(X, 2), Back = sign(ChevronLeft, 2), Go = sign(ChevronRight, 2), Down = sign(ChevronDown, 2), Tick = sign(Check, 2.4), Undo = sign(Undo2)
export const Play = sign(Three, 1.5, true), Pause = sign(Two, 0.5, true), Next = sign(SkipForward), Prev = sign(SkipBack)
export const Loud = sign(Volume2), Mute = sign(VolumeX), Up = sign(Upload), Load = sign(Download)
