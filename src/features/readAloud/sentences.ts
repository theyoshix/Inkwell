/**
 * Reading aloud goes a sentence at a time, and each sentence is found only
 * when it's about to be read, in the document as it is by then. So what's
 * typed ahead of the voice is read, and what's deleted isn't.
 */
import type { Node as PMNode } from '@tiptap/pm/model'

/** A stretch of the document. */
export interface Span {
  from: number
  to: number
}

/** A sentence to read: where it is, and its text, one character per document position. */
export interface Sentence extends Span {
  text: string
}

/** Titles and the like whose full stop doesn't end a sentence. */
const ABBREVIATION = /(?:^|[\s(“"‘'])(?:Mr|Mrs|Ms|Mx|Dr|Prof|St|Sr|Jr|Capt|Lt|Sgt|Col|Gen|Rev|vs)\.\s*$/

const segmenter = new Intl.Segmenter(undefined, { granularity: 'sentence' })

/** Something a voice would say: a letter or a digit. */
const SAYABLE = /[\p{L}\p{N}]/u

/** Split a paragraph into sentences, as offsets into it. */
export function splitSentences(text: string): Span[] {
  const out: Span[] = []
  for (const { index, segment } of segmenter.segment(text)) {
    const last = out.at(-1)
    if (last && ABBREVIATION.test(text.slice(last.from, last.to))) last.to = index + segment.length
    else out.push({ from: index, to: index + segment.length })
  }
  return out
}

/** Every sentence that ends after `after`, in document order, until `visit` returns true. */
function walk(doc: PMNode, after: number, visit: (sentence: Sentence) => boolean): void {
  let done = false
  doc.descendants((node, pos) => {
    if (done) return false
    if (!node.isTextblock) return true
    const start = pos + 1
    if (start + node.content.size <= after) return false
    // Inline nodes (a line break, a note's marker) are one character, so offsets line up with positions; they're read as a space.
    const text = node.textBetween(0, node.content.size, undefined, ' ')
    for (const s of splitSentences(text)) {
      if (start + s.to <= after) continue
      if (visit({ from: start + s.from, to: start + s.to, text: text.slice(s.from, s.to) })) {
        done = true
        break
      }
    }
    return false
  })
}

/** A sentence cut to a range, without the space around it. */
function clip(s: Sentence, from: number, to: number): Sentence {
  const text = s.text.slice(Math.max(0, from - s.from), Math.max(0, to - s.from))
  const start = Math.max(from, s.from) + (text.length - text.trimStart().length)
  return { from: start, to: start + text.trim().length, text: text.trim() }
}

/**
 * The next thing to read from a position: the sentence there (its rest, if
 * the position is inside one) or the next one with anything to say.
 * @param until - Where reading stops; the end of the document if left out.
 * @returns null when there's nothing left.
 */
export function nextSentence(doc: PMNode, from: number, until = doc.content.size): Sentence | null {
  let found: Sentence | null = null
  walk(doc, from, (s) => {
    if (s.from >= until) return true
    const part = clip(s, from, until)
    if (!SAYABLE.test(part.text)) return false
    found = part
    return true
  })
  return found
}

/** Where the sentence at a position begins, for reading from the caret. */
export function sentenceStart(doc: PMNode, pos: number): number {
  let start = pos
  walk(doc, pos, (s) => {
    if (s.from <= pos) start = s.from
    return true
  })
  return start
}

/** The last sentence before a position, or null at the top. */
export function previousSentence(doc: PMNode, pos: number): Sentence | null {
  let found: Sentence | null = null
  walk(doc, 0, (s) => {
    if (s.from >= pos) return true
    const part = clip(s, s.from, s.to)
    if (part.from < pos && SAYABLE.test(part.text)) found = part
    return false
  })
  return found
}

/** The word at a character of the text (voices say where they've got to, not always how long the word is). */
export function wordAt(text: string, index: number): Span {
  const rest = /^[\p{L}\p{M}\p{N}'’-]+/u.exec(text.slice(index))
  return { from: index, to: index + (rest?.[0].length ?? 0) }
}
