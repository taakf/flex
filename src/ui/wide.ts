/** How wide words are in the type of the app, as a share of its size. */
let pen: CanvasRenderingContext2D | null | undefined
const widths = new Map<string, number>()
export function wide(x: string, weight = 500, tight = 0): number {
  const key = `${weight} ${x}`, known = widths.get(key)
  if (known) return known + tight * x.length
  pen ??= document.createElement('canvas').getContext('2d')
  if (pen) pen.font = `${weight} 100px ${getComputedStyle(document.body).fontFamily}`
  const w = pen ? pen.measureText(x).width / 100 : x.length * 0.5
  // before the type of the app is there it would be the width of another one
  if (document.fonts?.status !== 'loading') widths.set(key, w)
  return w + tight * x.length
}
