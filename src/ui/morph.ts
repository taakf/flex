import { animate } from 'motion/react'

/** The button that starts becomes the button that pauses: one thing, that moves. */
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
    const to = document.querySelector<HTMLElement>('.keys .go'), icon = to?.firstElementChild
    if (!to || !icon) { g.remove(); el.style.visibility = ''; return }
    const b = to.getBoundingClientRect(), sign = icon.cloneNode(true) as HTMLElement
    Object.assign(sign.style, { position: 'absolute', left: '50%', top: '50%', translate: '-50% -50%', opacity: '0', color: 'var(--dark)', fontSize: getComputedStyle(to).fontSize })
    g.append(sign)
    to.style.visibility = 'hidden'
    // the word is gone, the sign comes while the button is still on its way
    void animate(sign, { opacity: [0, 1] }, { duration: 0.14, delay: 0.12 })
    void animate(g, { left: b.x, top: b.y, width: b.width, height: b.height }, { type: 'spring', duration: 0.4, bounce: 0 }).then(() => { to.style.visibility = ''; g.remove() })
  }))
}
