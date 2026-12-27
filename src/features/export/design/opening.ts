import type { Inline } from '../manuscript'

/** A chapter's first paragraph, taken apart to be set specially. */
export interface Opening {
  /** The letter to drop, with the quote or bracket before it; null for no drop cap. */
  cap: { mark: string; letter: string; italic?: boolean } | null
  /** The first few words (less the dropped letter), for small capitals; '' for none. */
  lead: string
  /** The style of the text the cap and lead came from. */
  style: { bold?: boolean; italic?: boolean }
  /** Everything after them. */
  rest: Inline[]
}

/** Most words set in small capitals. */
const LEAD_WORDS = 4

/**
 * Take a chapter's first paragraph apart: the letter to drop and the words
 * to set in small capitals, which stop where a clause or a style does. Null
 * when it doesn't begin with a word ("…and then", a note), so it's set as
 * it is.
 */
export function openingOf(inlines: Inline[], want: { dropCap: boolean; leadIn: boolean }): Opening | null {
  const [first, ...others] = inlines
  if (first?.kind !== 'text' || first.code || first.underline || first.strike || (!want.dropCap && !want.leadIn)) return null
  const text = first.text.trimStart()
  const start = /^([\p{Ps}\p{Pi}"'‘“„]*)([\p{L}\p{N}]\p{M}*)/u.exec(text)
  if (!start) return null
  const style = { ...(first.bold && { bold: true }), ...(first.italic && { italic: true }) }
  const from = want.dropCap ? start[0].length : 0
  let to = from
  if (want.leadIn) {
    // Whole words, up to the first that ends a clause.
    for (const word of text.matchAll(/\S+/g)) {
      to = Math.max(from, word.index + word[0].length)
      if (/[.,;:!?…—–]["'”’)\]]*$/.test(word[0]) || word[0].includes('—') || text.slice(0, to).split(/\s+/).length >= LEAD_WORDS) break
    }
  }
  const rest = text.slice(to)
  return {
    cap: want.dropCap ? { mark: start[1], letter: start[2].toUpperCase(), ...(first.italic && { italic: true }) } : null,
    lead: text.slice(from, to),
    style,
    rest: rest ? [{ ...first, text: rest }, ...others] : others,
  }
}
