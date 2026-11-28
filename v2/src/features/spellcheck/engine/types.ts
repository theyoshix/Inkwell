/**
 * The spellchecking engine contract. The editor and menus only talk to this
 * interface, so the engine can move (Web Worker today, possibly a Rust command
 * later) without touching them.
 */
export interface SpellChecker {
  /**
   * Which of `words` are misspelled. Words should already be normalized
   * (see `normalizeWord`).
   */
  check(words: string[]): Promise<string[]>
  /** Up to `limit` replacement suggestions for one word, best first. */
  suggest(word: string, limit?: number): Promise<string[]>
}

/** Messages the page sends to the spell worker. */
export type SpellRequest =
  | { id: number; type: 'check'; words: string[] }
  | { id: number; type: 'suggest'; word: string; limit: number }

/** Messages the spell worker sends back. */
export type SpellResponse =
  | { id: number; ok: true; result: string[] }
  | { id: number; ok: false; error: string }
