/* A small tap that can be felt. Safari has no command for it, but its switches make one: a hidden switch is turned with every important button.
   Where the phone does not know this, nothing happens. */
let box: HTMLLabelElement | undefined

export function touch() {
  try {
    if (!box) {
      if (!/iPhone/.test(navigator.userAgent)) return
      box = document.createElement('label')
      const i = document.createElement('input')
      i.type = 'checkbox'
      i.setAttribute('switch', '')
      box.ariaHidden = 'true'
      box.style.display = 'none'
      box.append(i)
      document.head.append(box)
    }
    box.click()
  } catch { /* only a nicety */ }
}
