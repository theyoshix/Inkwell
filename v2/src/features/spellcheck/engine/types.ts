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
  /** Unload a dictionary (one the writer removed or replaced), so it's read again if asked for. */
  forget(lang: SpellLanguage): Promise<void>
}

/** The dictionaries that come with Inkwell. */
export type BuiltinLanguage = 'en-US' | 'en-GB' | 'es' | 'fr' | 'pt-BR' | 'pt-PT' | 'nl' | 'sv' | 'da' | 'pl' | 'ca' | 'ru'

/** A dictionary: one that comes with Inkwell, or one the writer added (`own:` and its id). */
export type SpellLanguage = BuiltinLanguage | `own:${string}`

/** Messages the page sends to the spell worker. */
export type SpellRequest =
  | { id: number; type: 'check'; words: string[]; lang: SpellLanguage }
  | { id: number; type: 'suggest'; word: string; limit: number; lang: SpellLanguage }
  | { id: number; type: 'forget'; lang: SpellLanguage }

/** Messages the spell worker sends back. */
export type SpellResponse =
  | { id: number; ok: true; result: string[] }
  | { id: number; ok: false; error: string }
