/* What a film file holds: the pictures of a movement, one after the other, packed. This reads the mp4 (as `scripts/film.py` writes it: one track,
   no picture that needs a later one) and hands single pictures to the decoder of the phone. */

export interface Tape {
  codec: string
  description: Uint8Array<ArrayBuffer>
  /** where every picture lies in the file, and whether it stands on its own */
  at: Uint32Array
  size: Uint32Array
  key: Uint8Array
  data: Uint8Array<ArrayBuffer>
}

export function readTape(buffer: ArrayBuffer): Tape {
  const v = new DataView(buffer), name = (o: number) => String.fromCharCode(v.getUint8(o), v.getUint8(o + 1), v.getUint8(o + 2), v.getUint8(o + 3))
  /** the first box of this name between two places: where its content begins and where it ends */
  const box = (want: string, from: number, to: number): [number, number] => {
    for (let o = from; o + 8 <= to;) {
      let n = v.getUint32(o), head = 8
      if (n === 1) { n = Number(v.getBigUint64(o + 8)); head = 16 } else if (n === 0) n = to - o
      if (n < head) break
      if (name(o + 4) === want) return [o + head, o + n]
      o += n
    }
    throw new Error(`no ${want}`)
  }
  let at: [number, number] = [0, buffer.byteLength]
  for (const b of ['moov', 'trak', 'mdia', 'minf', 'stbl']) at = box(b, ...at)
  const table = (b: string) => box(b, ...at)[0]
  // the description of the pictures: sample entry (8 + 78 bytes before its own boxes), in it avcC
  const [sd, sdEnd] = box('stsd', ...at), entry = box('avc1', sd + 8, sdEnd), [c0, c1] = box('avcC', entry[0] + 78, entry[1])
  const description = new Uint8Array(buffer.slice(c0, c1)), codec = `avc1.${[1, 2, 3].map((i) => description[i].toString(16).padStart(2, '0')).join('')}`
  const sz = table('stsz'), one = v.getUint32(sz + 4), n = v.getUint32(sz + 8), size = Uint32Array.from({ length: n }, (_, i) => one || v.getUint32(sz + 12 + i * 4))
  // which pictures lie together in a chunk, and where the chunks lie
  const sc = table('stsc'), runs = Array.from({ length: v.getUint32(sc + 4) }, (_, i) => [v.getUint32(sc + 8 + i * 12) - 1, v.getUint32(sc + 12 + i * 12)])
  const co = table('stco'), chunks = v.getUint32(co + 4), where = new Uint32Array(n)
  for (let c = 0, i = 0, r = 0; c < chunks; c++) {
    while (r + 1 < runs.length && runs[r + 1][0] <= c) r++
    for (let k = 0, o = v.getUint32(co + 8 + c * 4); k < runs[r][1] && i < n; k++) { where[i] = o; o += size[i++] }
  }
  const ss = table('stss'), key = new Uint8Array(n)
  for (let i = 0; i < v.getUint32(ss + 4); i++) key[v.getUint32(ss + 8 + i * 4) - 1] = 1
  return { codec, description, at: where, size, key, data: new Uint8Array(buffer) }
}

/** The picture one has to begin with to get to this one. */
export const keyOf = (t: Pick<Tape, 'key'>, i: number) => { while (i > 0 && !t.key[i]) i--; return i }
