// The simulated phone has no camera: node camera.mjs DIST puts a drawn picture in its place, and leaves everything else of the app as it is.
// node camera.mjs DIST film: and somebody has trained there for two days and taken the photos already, so that the session offers the film.
import { readFileSync, writeFileSync } from 'node:fs'
const file = `${process.argv[2]}/index.html`, page = readFileSync(file, 'utf8')
const pretend = () => {
  const c = document.createElement('canvas'), x = c.getContext('2d')
  c.width = 1080
  c.height = 1440
  let n = 0
  const draw = () => {
    x.fillStyle = '#6b5648'; x.fillRect(0, 0, 1080, 1440)
    x.fillStyle = '#e8b796'; x.beginPath(); x.roundRect(0, 640, 760, 130, 60); x.fill(); x.beginPath(); x.ellipse(800, 730, 210, 74, 0.12, 0, 7); x.fill()
    x.fillStyle = '#fff'; x.font = '700 90px system-ui'; x.fillText(`picture ${++n}`, 60, 560)
  }
  draw()
  setInterval(draw, 100)
  // some simulated phones have nothing there at all: then the whole place is made
  const say = (s) => { try { navigator.sendBeacon('/__log', `camera: ${s}`) } catch {} }
  const getUserMedia = async (ask) => {
    if (!ask.video || ask.audio) throw new Error('only the picture')
    try { const s = c.captureStream(10); say(`${s.getVideoTracks().length} track`); return s } catch (e) { say(`${e}`); throw e }
  }
  say(navigator.mediaDevices ? 'the phone has a place for one' : `the phone has no place for one, safe: ${isSecureContext}`)
  say(typeof MediaRecorder === 'undefined' ? 'it cannot film' : `it films ${['video/mp4', 'video/webm'].filter((t) => MediaRecorder.isTypeSupported(t))}`)
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia, enumerateDevices: async () => [] } })
}
const trained = () => {
  if (localStorage.getItem('flex.v1')) return
  const day = (n) => { const d = new Date(Date.now() - n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
  localStorage.setItem('flex.v1', JSON.stringify({ v: 1, program: 5, log: [{ d: day(2), s: 'A', m: 20 }, { d: day(1), s: 'B', m: 18 }], tracks: {}, seen: [], told: ['intro', 'call', 'blocks'], place: 'home', kit: [], way: {}, sound: 'on', photo: { front: day(2), middle: day(2) } }))
}
writeFileSync(file, page.replace('<head>', `<head><script>(${pretend})()${process.argv[3] === 'film' ? `;(${trained})()` : ''}</script>`))
console.log('a drawn picture instead of the camera')
