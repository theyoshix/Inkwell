/** The word being replaced: finding it on the page, how a new one fits in, and putting it there. */
import type { EditorState, Transaction } from '@tiptap/pm/state'
import { splitSentences } from '@/features/readAloud/sentences'
import { matchCase, tokenize } from '@/features/spellcheck/tokenize'
import { vowelSound } from './wordForms'

/** A word on the page, with the sentence round it. */
export interface Spot {
  from: number
  to: number
  word: string
  /** The sentence up to the word, and from it on. */
  before: string
  after: string
}

/** One character for things that aren't text (a note, a hard break), so offsets stay the same as the page's. */
const LEAF = '\uFFFC'
/** A selection up to this many words can be looked up ("give up"). */
const PHRASE_MAX = 4

/** The word at a position, or the selected word or phrase; null when there isn't one. */
export function spotAt(state: EditorState, pos: number = state.selection.head): Spot | null {
  const { from: start, to: end, empty } = state.selection
  const selected = !empty && start <= pos && pos <= end
  const $pos = state.doc.resolve(selected ? start : pos)
  if (!$pos.parent.isTextblock || (selected && end > $pos.end())) return null
  const text = $pos.parent.textBetween(0, $pos.parent.content.size, undefined, LEAF)
  let from: number
  let to: number
  if (selected) {
    const raw = text.slice(start - $pos.start(), end - $pos.start())
    from = start - $pos.start() + (raw.length - raw.trimStart().length)
    to = from + raw.trim().length
    if (to <= from || raw.includes(LEAF) || raw.trim().split(/\s+/).length > PHRASE_MAX) return null
  } else {
    const at = $pos.parentOffset
    const token = tokenize(text).find((t) => t.from <= at && at <= t.to)
    if (!token) return null
    ;({ from, to } = token)
  }
  const sentence = splitSentences(text).find((s) => s.from <= from && from < s.to) ?? { from: 0, to: text.length }
  const clean = (s: string) => s.replaceAll(LEAF, ' ')
  return {
    from: $pos.start() + from,
    to: $pos.start() + to,
    word: text.slice(from, to),
    before: clean(text.slice(sentence.from, from)),
    after: clean(text.slice(to, Math.max(sentence.to, to))),
  }
}

/**
 * How a new word goes in: with the old one's capitals and possessive, and "a"
 * or "an" before it put right if the old one had it right.
 */
export function fitWord(spot: Pick<Spot, 'before' | 'word'>, text: string): { before: string; word: string } {
  const own = /['’]s$/.exec(spot.word)?.[0] ?? ''
  const word = matchCase(spot.word, text) + (/['’]s$/.test(text) ? '' : own)
  const article = /(^|[^\p{L}\p{N}'’])(an?)(\s+)$/iu.exec(spot.before)
  if (!article) return { before: spot.before, word }
  const [, lead, a, space] = article
  if ((a.length === 2) !== vowelSound(spot.word) || vowelSound(text) === vowelSound(spot.word)) return { before: spot.before, word }
  const fixed = vowelSound(text) ? `${a}n` : a[0]
  return { before: spot.before.slice(0, article.index) + lead + fixed + space, word }
}

/** The change that puts a new word in, as one step; null if the word isn't there any more. */
export function replaceSpot(state: EditorState, spot: Spot, text: string): Transaction | null {
  if (spot.to > state.doc.content.size || state.doc.textBetween(spot.from, spot.to, undefined, LEAF) !== spot.word) return null
  const fit = fitWord(spot, text)
  const tr = state.tr.insertText(fit.word, spot.from, spot.to)
  if (fit.before !== spot.before) {
    const article = /(an?)(\s+)$/i.exec(spot.before)!
    const at = spot.from - article[0].length
    // Only if it's really there: a note between them would shift the count.
    if (state.doc.textBetween(at, at + article[1].length) === article[1]) tr.insertText(vowelSound(text) ? `${article[1]}n` : article[1][0], at, at + article[1].length)
  }
  return tr.scrollIntoView()
}
