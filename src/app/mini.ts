/* A very small stand-in for React's hooks: enough to run one hook as the app runs it. */
interface Inst { cells: any[]; i: number; dirty: boolean; effects: (() => void)[]; out: any; f: () => any; dead?: boolean }
let me: Inst
const same = (a?: any[], b?: any[]) => !!a && !!b && a.length === b.length && a.every((x, k) => Object.is(x, b[k]))
export const useState = (init?: any) => { const it = me, k = it.i++; const c = (it.cells[k] ??= { v: typeof init === 'function' ? init() : init }); c.set ??= (x: any) => { const v = typeof x === 'function' ? x(c.v) : x; if (!Object.is(v, c.v)) { c.v = v; it.dirty = true; flush(it) } }; return [c.v, c.set] }
export const useRef = (v?: any) => { const it = me, k = it.i++; return (it.cells[k] ??= { current: v }) }
export const useMemo = (f: () => any, deps?: any[]) => { const it = me, k = it.i++, c = (it.cells[k] ??= {}); if (!same(c.deps, deps)) { c.v = f(); c.deps = deps } return c.v }
export const useCallback = (f: any, deps?: any[]) => useMemo(() => f, deps)
export const useEffect = (f: () => any, deps?: any[]) => { const it = me, k = it.i++, c = (it.cells[k] ??= {}); if (!same(c.deps, deps)) { it.effects.push(() => { c.off?.(); c.off = f() || undefined }); c.deps = deps } }
export const useLayoutEffect = useEffect
export const useSyncExternalStore = (sub: any, get: () => any) => { const [, set] = useState(0), v = get(); useEffect(() => sub(() => set((n: number) => n + 1)), []); return v }
let depth = 0
const queue = new Set<Inst>()
function flush(it: Inst) { queue.add(it); if (depth) return; run() }
function run() { depth++; try { while (queue.size) { const it = [...queue][0]; queue.delete(it); if (it.dead) continue; it.dirty = false; const was = me; me = it; it.i = 0; it.out = it.f(); me = was; const e = it.effects.splice(0); e.forEach((x) => x()) } } finally { depth-- } }
/** Taps are one batch, as in React. */
export function act(f: () => void) { depth++; try { f() } finally { depth-- } run() }
export function mount(f: () => any) { const it: Inst = { cells: [], i: 0, dirty: true, effects: [], out: undefined, f }; queue.add(it); if (!depth) run(); return { get now() { return it.out }, off() { it.dead = true; it.cells.forEach((c) => c?.off?.()) } } }
export const createContext = () => ({}), use = () => ({}), version = '19'
export default {}
