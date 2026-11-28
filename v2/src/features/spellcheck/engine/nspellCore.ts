/**
 * The actual checking logic, on top of nspell (a JavaScript Hunspell
 * implementation). Kept free of worker plumbing so it can be unit-tested in Node.
 */
import nspell from 'nspell'

/** A loaded dictionary that can check and suggest synchronously. */
export interface SpellCore {
  /** Is the word spelled correctly (Hunspell casing rules apply: "The" is fine)? */
  correct(word: string): boolean
  /** Replacement suggestions, best first, at most `limit`. */
  suggest(word: string, limit: number): string[]
}

/**
 * Load a Hunspell dictionary.
 *
 * @param aff - Contents of the `.aff` (affix rules) file.
 * @param dic - Contents of the `.dic` (word list) file.
 */
export function createSpellCore(aff: string, dic: string): SpellCore {
  const spell = nspell(aff, dic)
  return {
    correct: (word) => spell.correct(word),
    suggest: (word, limit) => spell.suggest(word).slice(0, limit),
  }
}
