/**
 * Finding where an editor's change goes in a chapter as it is now. The
 * paragraph it was made in is found by its words, exactly or nearly (some of
 * its changes may be accepted already, or the writer has been at it since),
 * and the place in it by lining the two up word by word. A change whose own
 * words aren't there any more isn't found, never guessed at. Pure.
 */
import type { TextBlock } from '@/features/betaReaders/locate'
import type { EditorEdit } from '@/domain/types'

/** How much of a paragraph has to be left for it to be the same one. */
const ALIKE = 0.5
/** Paragraphs so long that lining them up would take too long are only found unchanged. */
const MOST_CELLS = 4_000_000

const tokens = (s: string) => s.match(/[\p{L}\p{N}'’]+|[^\p{L}\p{N}'’]/gu) ?? []
const wordsOf = (s: string) => s.toLowerCase().match(/[\p{L}\p{N}'’]+/gu) ?? []

/** How much of two paragraphs' words are the same: 0 none, 1 all. */
function likeness(a: string, b: string): number {
  if (a === b) return 1
  const [x, y] = [wordsOf(a), wordsOf(b)]
  if (!x.length || !y.length) return 0
  const left = new Map<string, number>()
  for (const w of x) left.set(w, (left.get(w) ?? 0) + 1)
  let shared = 0
  for (const w of y) {
    const n = left.get(w) ?? 0
    if (n) shared++
    left.set(w, n - 1)
  }
  return (2 * shared) / (x.length + y.length)
}

/** For each character of `a`, the same one's place in `b`, or -1 where it's gone. Null when they're too long to line up. */
export function lineUp(a: string, b: string): Int32Array | null {
  const map = new Int32Array(a.length).fill(-1)
  let head = 0
  while (head < a.length && head < b.length && a[head] === b[head]) head++
  // Back to where a word starts, so "quick" doesn't share its q with "quiet".
  while (head > 0 && (head < a.length || head < b.length) && /[\p{L}\p{N}'’]/u.test(a[head - 1])) head--
  let tail = 0
  while (tail < a.length - head && tail < b.length - head && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail++
  while (tail > 0 && /[\p{L}\p{N}'’]/u.test(a[a.length - tail])) tail--
  for (let i = 0; i < head; i++) map[i] = i
  for (let i = 1; i <= tail; i++) map[a.length - i] = b.length - i

  const [x, y] = [tokens(a.slice(head, a.length - tail)), tokens(b.slice(head, b.length - tail))]
  const across = y.length + 1
  if ((x.length + 1) * across > MOST_CELLS) return null
  // The longest run of words the two share, in order.
  const best = new Uint16Array((x.length + 1) * across)
  for (let i = x.length - 1; i >= 0; i--)
    for (let j = y.length - 1; j >= 0; j--) best[i * across + j] = x[i] === y[j] ? best[(i + 1) * across + j + 1] + 1 : Math.max(best[(i + 1) * across + j], best[i * across + j + 1])
  let [i, j, p, q] = [0, 0, head, head]
  while (i < x.length && j < y.length) {
    if (x[i] === y[j]) {
      for (let k = 0; k < x[i].length; k++) map[p + k] = q + k
      p += x[i++].length
      q += y[j++].length
    } else if (best[(i + 1) * across + j] >= best[i * across + j + 1]) p += x[i++].length
    else q += y[j++].length
  }
  return map
}

/** The words a change takes out, with a line break for each paragraph's end. */
export function quoteOf({ paras, from, to }: Pick<EditorEdit, 'paras' | 'from' | 'to'>): string {
  if (paras.length === 1) return paras[0].slice(from, to)
  return [paras[0].slice(from), ...paras.slice(1, -1), paras.at(-1)!.slice(0, to)].join('\n')
}

/** How much of a neighbouring paragraph is kept to know it by. */
export const AROUND = 80

/** Which block a change's first paragraph is now, or -1. */
function blockOf(blocks: readonly TextBlock[], { paras, around }: EditorEdit): number {
  const beside = (i: number) => Number((blocks[i - 1]?.text ?? '').slice(0, AROUND) === around[0]) + Number((blocks[i + paras.length]?.text ?? '').slice(0, AROUND) === around[1])
  let found = -1
  let score = 0
  blocks.forEach(({ text }, i) => {
    const like = likeness(paras[0], text)
    if (like < ALIKE) return
    // The same words come first; among paragraphs that are alike, the one with the same neighbours.
    const s = like + (like === 1 ? 1 : 0) + beside(i) * 0.2
    if (s > score) [found, score] = [i, s]
  })
  return found
}

/** Where a change goes: the document positions of what it takes out (the same twice when it only puts something in). */
export interface EditRange {
  from: number
  to: number
}

/** Where a change goes in a chapter's blocks (`textBlocks` with its scene breaks), or null when its words aren't there. */
export function findEdit(blocks: readonly TextBlock[], edit: EditorEdit): EditRange | null {
  const first = blockOf(blocks, edit)
  if (first < 0) return null
  const { paras, from, to } = edit
  const last = paras.length - 1
  if (first + last >= blocks.length) return null
  const [a, b] = [blocks[first], blocks[first + last]]
  const startMap = lineUp(paras[0], a.text)
  const endMap = last ? lineUp(paras[last], b.text) : startMap
  if (!startMap || !endMap) return null

  /** A place between two characters, found by either of them. */
  const between = (offset: number, map: Int32Array, block: TextBlock): number | null => {
    if (offset > 0 && map[offset - 1] >= 0) return block.at[map[offset - 1]] + 1
    if (offset === 0 && (!map.length || map[0] === 0)) return block.at[0]
    if (offset < map.length && map[offset] >= 0) return block.at[map[offset]]
    return null
  }
  /** Whether characters are all still there, one after the other. */
  const whole = (map: Int32Array, start: number, end: number) => {
    for (let i = start; i < end; i++) if (map[i] < 0 || (i > start && map[i] !== map[i - 1] + 1)) return false
    return true
  }

  if (!last) {
    if (from === to) {
      const at = between(from, startMap, a)
      return at === null ? null : { from: at, to: at }
    }
    return whole(startMap, from, to) ? { from: a.at[startMap[from]], to: a.at[startMap[to - 1]] + 1 } : null
  }
  // Over several paragraphs: the end of the first, all of those between, and the start of the last.
  if (!whole(startMap, from, paras[0].length) || (from < paras[0].length && startMap[paras[0].length - 1] !== a.text.length - 1)) return null
  if (!whole(endMap, 0, to) || (to > 0 && endMap[0] !== 0)) return null
  for (let i = 1; i < last; i++) if (blocks[first + i].text !== paras[i]) return null
  const start = from < paras[0].length ? a.at[startMap[from]] : a.at[a.text.length]
  return { from: start, to: to > 0 ? b.at[endMap[to - 1]] + 1 : b.at[0] }
}
