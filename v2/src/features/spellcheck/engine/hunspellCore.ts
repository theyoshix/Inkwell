/**
 * The actual checking logic, on top of Hunspell itself compiled to
 * WebAssembly (hunspell-wasm, used under the MPL). Kept free of worker
 * plumbing so it can be unit-tested in Node.
 */
import { createHunspellFromStrings } from 'hunspell-wasm'

/** A loaded dictionary that can check and suggest synchronously. */
export interface SpellCore {
  /** Is the word spelled correctly (Hunspell casing rules apply: "The" is fine)? */
  correct(word: string): boolean
  /** Replacement suggestions, best first, at most `limit`. */
  suggest(word: string, limit: number): string[]
  /** Free the dictionary's memory. The core can't be used afterwards. */
  dispose(): void
}

/**
 * Load a Hunspell dictionary.
 *
 * @param aff - Contents of the `.aff` (affix rules) file, declaring `SET UTF-8`.
 * @param dic - Contents of the `.dic` (word list) file.
 */
export async function createSpellCore(aff: string, dic: string): Promise<SpellCore> {
  const hunspell = await createHunspellFromStrings(aff, dic)
  return {
    correct: (word) => hunspell.testSpelling(word),
    suggest: (word, limit) => hunspell.getSpellingSuggestions(word).slice(0, limit),
    dispose: () => hunspell.dispose(),
  }
}
