/**
 * The spellchecking engine contract. The editor and menus only talk to this
 * interface, so the engine can move (Web Worker today, possibly a Rust command
 * later) without touching them.
 */
export interface SpellChecker {
  /**
   * Which of `words` are misspelled. Words should already be normalized
   * (see `normalizeWord`).
   * @param lang - The dictionary (default American English).
   */
  check(words: string[], lang?: SpellLanguage): Promise<string[]>
  /** Up to `limit` replacement suggestions for one word, best first. */
  suggest(word: string, limit?: number, lang?: SpellLanguage): Promise<string[]>
}

/** The dictionaries Inkwell has: American and British English. */
export type SpellLanguage = 'en-US' | 'en-GB'

/** Messages the page sends to the spell worker. */
export type SpellRequest =
  | { id: number; type: 'check'; words: string[]; lang: SpellLanguage }
  | { id: number; type: 'suggest'; word: string; limit: number; lang: SpellLanguage }

/** Messages the spell worker sends back. */
export type SpellResponse =
  | { id: number; ok: true; result: string[] }
  | { id: number; ok: false; error: string }
