/**
 * Reading a TrueType font well enough to set a book in it and embed it in a
 * PDF: unpacking the .woff files the app ships, which glyph draws a
 * character, its shape, how wide it is, kerning between pairs and the usual
 * ligatures (fi, fl). Nothing else is needed from a font, so there's no font library.
 */
import { unzlibSync } from 'fflate'

/** What's needed from one font file. */
export interface TrueType {
  unitsPerEm: number
  /** Bounding box, heights and slant, for the PDF's description of the font. */
  box: [number, number, number, number]
  ascent: number
  descent: number
  capHeight: number
  italicAngle: number
  /** The glyph for a code point; undefined when the font hasn't got one. */
  glyph: (codePoint: number) => number | undefined
  /** A glyph's width, in font units. */
  advance: (glyph: number) => number
  /** Space added between two glyphs (usually negative), in font units. */
  kern: (left: number, right: number) => number
  /** The longest ligature these glyphs start with: its glyph and how many it takes the place of. */
  ligature: (glyphs: readonly number[], at: number) => { glyph: number; count: number } | null
  /** A glyph's shape as an SVG path in font units, with up being positive; '' for a space. */
  outline: (glyph: number) => string
  /** The font as a plain .ttf, with only the tables a PDF needs. */
  file: Uint8Array
}

type Tables = Map<string, Uint8Array>

/** The tables of a .woff file. */
function unpack(woff: Uint8Array): Tables {
  const v = view(woff)
  if (v.getUint32(0) !== 0x774f4646) throw new Error('Not a .woff font')
  const tables: Tables = new Map()
  for (let i = 0, at = 44; i < v.getUint16(12); i++, at += 20) {
    const [offset, packed, size] = [v.getUint32(at + 4), v.getUint32(at + 8), v.getUint32(at + 12)]
    const bytes = woff.subarray(offset, offset + packed)
    tables.set(tagAt(v, at), packed < size ? unzlibSync(bytes) : bytes)
  }
  return tables
}

const view = (b: Uint8Array) => new DataView(b.buffer, b.byteOffset, b.byteLength)
const tagAt = (v: DataView, at: number) => String.fromCharCode(v.getUint8(at), v.getUint8(at + 1), v.getUint8(at + 2), v.getUint8(at + 3))

const KEPT = ['OS/2', 'cmap', 'cvt ', 'fpgm', 'glyf', 'head', 'hhea', 'hmtx', 'loca', 'maxp', 'name', 'post', 'prep']

/** Put tables together as a .ttf file. */
function pack(tables: Tables): Uint8Array {
  const kept = KEPT.flatMap((tag) => (tables.has(tag) ? [{ tag, data: tables.get(tag)! }] : []))
  const padded = (n: number) => (n + 3) & ~3
  const out = new Uint8Array(12 + kept.length * 16 + kept.reduce((n, t) => n + padded(t.data.length), 0))
  const v = view(out)
  const power = Math.floor(Math.log2(kept.length))
  v.setUint32(0, 0x00010000)
  v.setUint16(4, kept.length)
  v.setUint16(6, 16 * 2 ** power)
  v.setUint16(8, power)
  v.setUint16(10, kept.length * 16 - 16 * 2 ** power)
  let at = 12 + kept.length * 16
  kept.forEach(({ tag, data }, i) => {
    out.set(data, at)
    let sum = 0
    for (let p = at; p < at + padded(data.length); p += 4) sum = (sum + v.getUint32(p)) >>> 0
    const entry = 12 + i * 16
    for (let c = 0; c < 4; c++) out[entry + c] = tag.charCodeAt(c)
    v.setUint32(entry + 4, sum)
    v.setUint32(entry + 8, at)
    v.setUint32(entry + 12, data.length)
    at += padded(data.length)
  })
  return out
}

/** Which glyph draws each code point (cmap formats 4 and 12). */
function readCmap(cmap: Uint8Array): Map<number, number> {
  const v = view(cmap)
  const out = new Map<number, number>()
  for (let i = 0; i < v.getUint16(2); i++) {
    const platform = v.getUint16(4 + i * 8)
    const at = v.getUint32(8 + i * 8)
    const format = v.getUint16(at)
    if (platform !== 0 && platform !== 3) continue
    if (format === 12) {
      for (let g = 0; g < v.getUint32(at + 12); g++) {
        const [first, last, glyph] = [0, 4, 8].map((o) => v.getUint32(at + 16 + g * 12 + o))
        for (let c = first; c <= last; c++) out.set(c, glyph + c - first)
      }
    } else if (format === 4) {
      const segs = v.getUint16(at + 6) / 2
      const [ends, starts, deltas, offsets] = [at + 14, at + 16 + segs * 2, at + 16 + segs * 4, at + 16 + segs * 6]
      for (let s = 0; s < segs; s++) {
        const [end, start, delta, offset] = [ends, starts, deltas, offsets].map((o) => v.getUint16(o + s * 2))
        for (let c = start; c <= end && c !== 0xffff; c++) {
          const raw = offset ? v.getUint16(offsets + s * 2 + offset + (c - start) * 2) : c
          const glyph = raw || !offset ? (raw + delta) & 0xffff : 0
          if (glyph) out.set(c, glyph)
        }
      }
    }
  }
  return out
}

/** Where each glyph is in a coverage table: glyph → its index there. */
function coverage(v: DataView, at: number): Map<number, number> {
  const out = new Map<number, number>()
  const count = v.getUint16(at + 2)
  if (v.getUint16(at) === 1) for (let i = 0; i < count; i++) out.set(v.getUint16(at + 4 + i * 2), i)
  else
    for (let i = 0; i < count; i++) {
      const [first, last, index] = [0, 2, 4].map((o) => v.getUint16(at + 4 + i * 6 + o))
      for (let g = first; g <= last; g++) out.set(g, index + g - first)
    }
  return out
}

/** The class of each glyph in a class table; the rest are class 0. */
function classes(v: DataView, at: number): Map<number, number> {
  const out = new Map<number, number>()
  if (v.getUint16(at) === 1) {
    const first = v.getUint16(at + 2)
    for (let i = 0; i < v.getUint16(at + 4); i++) out.set(first + i, v.getUint16(at + 6 + i * 2))
  } else
    for (let i = 0; i < v.getUint16(at + 2); i++) {
      const [first, last, cls] = [0, 2, 4].map((o) => v.getUint16(at + 4 + i * 6 + o))
      for (let g = first; g <= last; g++) out.set(g, cls)
    }
  return out
}

/**
 * The subtables of a feature's lookups of one type, for a script (else the
 * font's default, else its first): one list per lookup, in order.
 */
function featureTables(v: DataView, script: string, feature: string, type: number, extension: number): number[][] {
  const [scripts, features, lookups] = [4, 6, 8].map((o) => v.getUint16(o))
  const found = new Map<string, number>()
  for (let i = 0; i < v.getUint16(scripts); i++) found.set(tagAt(v, scripts + 2 + i * 6), scripts + v.getUint16(scripts + 2 + i * 6 + 4))
  const table = found.get(script) ?? found.get('DFLT') ?? [...found.values()][0]
  const lang = table && v.getUint16(table) ? table + v.getUint16(table) : 0
  if (!lang) return []
  const wanted = new Set<number>()
  for (let i = 0; i < v.getUint16(lang + 4); i++) {
    const record = features + 2 + v.getUint16(lang + 6 + i * 2) * 6
    if (tagAt(v, record) !== feature) continue
    const at = features + v.getUint16(record + 4)
    for (let l = 0; l < v.getUint16(at + 2); l++) wanted.add(v.getUint16(at + 4 + l * 2))
  }
  return [...wanted].sort((a, b) => a - b).map((index) => {
    const at = lookups + v.getUint16(lookups + 2 + index * 2)
    const kind = v.getUint16(at)
    return Array.from({ length: v.getUint16(at + 4) }, (_, i) => at + v.getUint16(at + 6 + i * 2)).flatMap((sub) => {
      if (kind === type) return [sub]
      return kind === extension && v.getUint16(sub + 2) === type ? [sub + v.getUint32(sub + 4)] : []
    })
  })
}

const bits = (n: number) => {
  let count = 0
  for (let x = n; x; x &= x - 1) count++
  return count
}

type PairTable = (left: number, right: number) => number | null

/** One pair-adjustment subtable: how much a pair moves, or null when it says nothing about it. */
function pairTable(v: DataView, at: number): PairTable {
  const covered = coverage(v, at + v.getUint16(at + 2))
  const [first, second] = [v.getUint16(at + 4), v.getUint16(at + 6)]
  const size = 2 * (bits(first) + bits(second))
  // Where the change to the first glyph's width sits in its values.
  const moves = first & 4 ? 2 * bits(first & 3) : -1
  const read = (value: number) => (moves < 0 ? 0 : v.getInt16(value + moves))
  if (v.getUint16(at) === 1) {
    const pairs = new Map<number, Map<number, number>>()
    for (const [glyph, index] of covered) {
      const set = at + v.getUint16(at + 10 + index * 2)
      const row = new Map<number, number>()
      for (let i = 0; i < v.getUint16(set); i++) row.set(v.getUint16(set + 2 + i * (2 + size)), read(set + 4 + i * (2 + size)))
      pairs.set(glyph, row)
    }
    return (left, right) => pairs.get(left)?.get(right) ?? null
  }
  const [lefts, rights] = [classes(v, at + v.getUint16(at + 8)), classes(v, at + v.getUint16(at + 10))]
  const columns = v.getUint16(at + 14)
  return (left, right) => (covered.has(left) ? read(at + 16 + ((lefts.get(left) ?? 0) * columns + (rights.get(right) ?? 0)) * size) : null)
}

/** Kerning from the font's GPOS table. */
function readKerning(gpos: Uint8Array | undefined, script: string): TrueType['kern'] {
  if (!gpos) return () => 0
  const v = view(gpos)
  const lookups = featureTables(v, script, 'kern', 2, 9).map((subs) => subs.map((at) => pairTable(v, at)))
  return (left, right) => {
    let total = 0
    for (const subtables of lookups)
      for (const sub of subtables) {
        const value = sub(left, right)
        if (value === null) continue
        total += value
        break
      }
    return total
  }
}

/** Standard ligatures from the font's GSUB table. */
function readLigatures(gsub: Uint8Array | undefined, script: string): TrueType['ligature'] {
  if (!gsub) return () => null
  const v = view(gsub)
  const byFirst = new Map<number, { rest: number[]; glyph: number }[]>()
  for (const at of featureTables(v, script, 'liga', 4, 7).flat()) {
    for (const [glyph, index] of coverage(v, at + v.getUint16(at + 2))) {
      const set = at + v.getUint16(at + 6 + index * 2)
      const list = byFirst.get(glyph) ?? []
      for (let i = 0; i < v.getUint16(set); i++) {
        const lig = set + v.getUint16(set + 2 + i * 2)
        list.push({ glyph: v.getUint16(lig), rest: Array.from({ length: v.getUint16(lig + 2) - 1 }, (_, n) => v.getUint16(lig + 4 + n * 2)) })
      }
      byFirst.set(glyph, list)
    }
  }
  for (const list of byFirst.values()) list.sort((a, b) => b.rest.length - a.rest.length)
  return (glyphs, at) => {
    const hit = byFirst.get(glyphs[at])?.find((l) => l.rest.every((g, i) => glyphs[at + 1 + i] === g))
    return hit ? { glyph: hit.glyph, count: hit.rest.length + 1 } : null
  }
}

interface Point {
  x: number
  y: number
  /** On the curve; otherwise it pulls the curve towards it. */
  on: boolean
}

/** Bits of a composite glyph's flags: how its parts are written down. */
const PART = { words: 1, offsets: 2, scale: 8, more: 0x20, twoScales: 0x40, matrix: 0x80 }

/** The closed curves a glyph is drawn with (glyf and loca tables). An accented letter is made of other glyphs, moved into place. */
function contours(glyf: DataView, loca: DataView, long: boolean, glyph: number, depth = 0): Point[][] {
  const start = (g: number) => (long ? loca.getUint32(g * 4) : loca.getUint16(g * 2) * 2)
  let at = start(glyph)
  if (at === start(glyph + 1) || depth > 5) return []
  const count = glyf.getInt16(at)
  at += 10
  if (count < 0) {
    const out: Point[][] = []
    let flags: number
    do {
      flags = glyf.getUint16(at)
      const part = glyf.getUint16(at + 2)
      const words = !!(flags & PART.words)
      const move = [0, 1].map((i) => (flags & PART.offsets ? (words ? glyf.getInt16(at + 4 + i * 2) : glyf.getInt8(at + 4 + i)) : 0))
      at += words ? 8 : 6
      const numbers = flags & PART.matrix ? 4 : flags & PART.twoScales ? 2 : flags & PART.scale ? 1 : 0
      const n = Array.from({ length: numbers }, (_, i) => glyf.getInt16(at + i * 2) / 16384)
      at += numbers * 2
      const [a, b, c, d] = numbers === 4 ? n : [n[0] ?? 1, 0, 0, n[1] ?? n[0] ?? 1]
      for (const curve of contours(glyf, loca, long, part, depth + 1)) out.push(curve.map(({ x, y, on }) => ({ x: a * x + c * y + move[0], y: b * x + d * y + move[1], on })))
    } while (flags & PART.more)
    return out
  }

  const ends = Array.from({ length: count }, (_, i) => glyf.getUint16(at + i * 2))
  const total = (ends[count - 1] ?? -1) + 1
  at += count * 2
  at += 2 + glyf.getUint16(at) // skips the hints
  const flags: number[] = []
  while (flags.length < total) {
    const flag = glyf.getUint8(at++)
    const times = flag & 8 ? glyf.getUint8(at++) + 1 : 1
    for (let i = 0; i < times; i++) flags.push(flag)
  }
  /** One coordinate of every point, each written as the step from the last. */
  const along = (short: number, same: number) => {
    let value = 0
    return flags.map((flag) => {
      if (flag & short) value += glyf.getUint8(at++) * (flag & same ? 1 : -1)
      else if (!(flag & same)) {
        value += glyf.getInt16(at)
        at += 2
      }
      return value
    })
  }
  const xs = along(2, 16)
  const ys = along(4, 32)
  return ends.map((end, i) => Array.from({ length: end - (i ? ends[i - 1] : -1) }, (_, n) => {
    const p = (i ? ends[i - 1] + 1 : 0) + n
    return { x: xs[p], y: ys[p], on: !!(flags[p] & 1) }
  }))
}

/** A closed curve as an SVG path. Between two points off the curve there's one on it, halfway. */
function curvePath(points: Point[]): string {
  if (points.length < 2) return ''
  const middle = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, on: true })
  const all = points.flatMap((p, i) => {
    const before = points[(i || points.length) - 1]
    return p.on || before.on ? [p] : [middle(before, p), p]
  })
  const first = all.findIndex((p) => p.on)
  const round = [...all.slice(first), ...all.slice(0, first), all[first]]
  const pair = ({ x, y }: Point) => `${Number(x.toFixed(2))},${Number(y.toFixed(2))}`
  let path = `M${pair(round[0])}`
  for (let i = 1; i < round.length; i++) path += round[i].on ? ` L${pair(round[i])}` : ` Q${pair(round[i])} ${pair(round[++i])}`
  return `${path} Z`
}

/** Read a .woff font. `script` ('latn', 'grek', 'cyrl') picks whose kerning and ligatures apply. */
export function readWoff(woff: Uint8Array, script = 'latn'): TrueType {
  const tables = unpack(woff)
  const need = (tag: string) => {
    const t = tables.get(tag)
    if (!t) throw new Error(`The font has no ${tag} table`)
    return view(t)
  }
  const [head, hhea, hmtx, os2, post] = ['head', 'hhea', 'hmtx', 'OS/2', 'post'].map(need)
  const cmap = readCmap(tables.get('cmap') ?? new Uint8Array(4))
  const widths = hhea.getUint16(34)
  const ascent = hhea.getInt16(4)
  const outlines = new Map<number, string>()
  const outline = (g: number) => {
    let path = outlines.get(g)
    if (path === undefined) outlines.set(g, (path = contours(need('glyf'), need('loca'), head.getInt16(50) === 1, g).map(curvePath).filter(Boolean).join(' ')))
    return path
  }
  return {
    unitsPerEm: head.getUint16(18),
    box: [head.getInt16(36), head.getInt16(38), head.getInt16(40), head.getInt16(42)],
    ascent,
    descent: hhea.getInt16(6),
    capHeight: os2.getUint16(0) >= 2 ? os2.getInt16(88) : ascent,
    italicAngle: post.getInt32(4) / 65536,
    glyph: (c) => cmap.get(c),
    advance: (g) => hmtx.getUint16(Math.min(g, widths - 1) * 4),
    kern: readKerning(tables.get('GPOS'), script),
    ligature: readLigatures(tables.get('GSUB'), script),
    outline,
    file: pack(tables),
  }
}
