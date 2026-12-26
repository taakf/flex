import { animate } from 'motion/react'

/** The button that starts goes to its place in the session: one thing, that moves. */
export function morph(el: HTMLElement) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const a = el.getBoundingClientRect(), g = document.createElement('div'), words = el.cloneNode(true) as HTMLElement
  Object.assign(g.style, { position: 'fixed', zIndex: '5', left: `${a.x}px`, top: `${a.y}px`, width: `${a.width}px`, height: `${a.height}px`, borderRadius: '30px', background: 'var(--main)', pointerEvents: 'none', overflow: 'hidden' })
  Object.assign(words.style, { position: 'absolute', left: '0', top: '0', width: `${a.width}px`, height: `${a.height}px` })
  g.ariaHidden = 'true'
  g.append(words)
  document.body.append(g)
  el.style.visibility = 'hidden'
  void animate(words, { opacity: 0 }, { duration: 0.07 })
  // the page with the other button comes in the next moment, or, before the first session, a page without one
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const to = document.querySelector<HTMLElement>('.keys .go')
    if (!to) { g.remove(); el.style.visibility = ''; return }
    const b = to.getBoundingClientRect(), is = getComputedStyle(to), sign = to.cloneNode(true) as HTMLElement
    Object.assign(sign.style, { position: 'absolute', left: '50%', top: '0', width: `${b.width}px`, height: '100%', translate: '-50% 0', padding: is.padding, fontSize: is.fontSize, opacity: '0', background: 'none' })
    const right = to.querySelector('.right'), count = sign.querySelector<HTMLElement>('.right')
    if (right && count) { const r = getComputedStyle(right); Object.assign(count.style, { fontSize: r.fontSize, fontWeight: r.fontWeight, letterSpacing: r.letterSpacing }) }
    sign.removeAttribute('data-do')
    g.append(sign)
    to.style.visibility = 'hidden'
    // the old word is gone, the new one comes while the button is still on its way
    void animate(sign, { opacity: [0, 1] }, { duration: 0.14, delay: 0.12 })
    void animate(g, { left: b.x, top: b.y, width: b.width, height: b.height }, { type: 'spring', duration: 0.4, bounce: 0 }).then(() => { to.style.visibility = ''; g.remove() })
  }))
}
