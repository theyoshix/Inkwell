/**
 * Splitting prose into checkable words.
 *
 * Words are runs of letters, optionally joined by apostrophes (don't, Mira's,
 * l'homme) or a middle dot (Catalan col·lecció).
 * Hyphens split words, so each half of "well-known" is checked on its own.
 * Digits never appear in words, so "3rd" and "1920s" are skipped.
 */

/** A word and where it sits in the text it came from. */
export interface WordToken {
  /** The word as written, e.g. `Mira’s`. */
  word: string
  /** Start offset in the source text. */
  from: number
  /** End offset (exclusive). */
  to: number
}

// Lookarounds keep a word from starting or ending against a digit, so "3rd" yields nothing.
const WORD = /(?<![\p{L}\p{M}\p{N}])[\p{L}\p{M}]+(?:['’·][\p{L}\p{M}]+)*(?![\p{L}\p{M}\p{N}])/gu

/** Every word in `text`, in order. */
export function tokenize(text: string): WordToken[] {
  const out: WordToken[] = []
  for (const m of text.matchAll(WORD)) {
    out.push({ word: m[0], from: m.index, to: m.index + m[0].length })
  }
  return out
}

/**
 * Should this word be spellchecked at all? Skips single letters, ALL-CAPS
 * (acronyms, shouting) and words with capitals inside (iPhone, McAllister-style
 * coinages, which dictionaries handle badly).
 */
export function shouldCheck(word: string): boolean {
  if ([...word].length < 2) return false
  if (word === word.toUpperCase()) return false
  if (/\p{Lu}/u.test(word.slice(1))) return false
  return true
}

/**
 * The form used for dictionary lookups and caches: curly apostrophes (from
 * smart typography) become straight ones, which is what Hunspell dictionaries use.
 */
export function normalizeWord(word: string): string {
  return word.replace(/’/g, "'")
}

/**
 * Adapt a suggestion to the original's capitalization: "Teh" -> "The",
 * "TEH" -> "THE". Suggestions that already carry capitals (names) are kept.
 */
export function matchCase(original: string, suggestion: string): string {
  if (original.length > 1 && original === original.toUpperCase()) return suggestion.toUpperCase()
  if (/^\p{Lu}/u.test(original) && /^\p{Ll}/u.test(suggestion)) {
    return suggestion[0].toUpperCase() + suggestion.slice(1)
  }
  return suggestion
}
