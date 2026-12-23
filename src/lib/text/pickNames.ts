/**
 * Matching names in a list as they're typed (linking a card, say). Stricter
 * than the quick-jump's fuzzy match: letters scattered through a name don't
 * count, so typing a name nobody has finds nothing and can be offered as new.
 */

/** A name as compared: no accents, no capitals, single spaces. */
export function foldName(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim().replace(/\s+/g, ' ')
}

/**
 * How well a name fits what's typed.
 * @returns 4 for the name itself, 3 when it starts that way, 2 when every
 *   word typed starts one of its words, 1 when it holds the text somewhere,
 *   null when it doesn't. Nothing typed fits everything (0).
 */
export function nameScore(query: string, name: string): number | null {
  const q = foldName(query)
  const n = foldName(name)
  if (!q) return 0
  if (n === q) return 4
  if (n.startsWith(q)) return 3
  const words = n.split(/[^\p{L}\p{N}]+/u)
  if (q.split(' ').every((typed) => words.some((w) => w.startsWith(typed)))) return 2
  return n.includes(q) ? 1 : null
}

/**
 * The items whose names fit what's typed, best first; ones that fit equally
 * well keep the order they came in.
 * @param names - Every name an item goes by (a name and its aliases); the best one counts.
 */
export function pickByName<T>(query: string, items: T[], names: (item: T) => string[]): T[] {
  return items
    .map((item) => ({ item, score: Math.max(-1, ...names(item).map((n) => nameScore(query, n) ?? -1)) }))
    .filter((r) => r.score >= 0)
    .sort((a, b) => b.score - a.score)
    .map((r) => r.item)
}
