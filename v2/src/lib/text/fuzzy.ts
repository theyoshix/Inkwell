/**
 * Small subsequence fuzzy matcher for the quick-jump palette.
 * Consecutive letters and word starts score extra, so "gm" ranks "Glass Marsh" high.
 *
 * @returns null when `query` is not a subsequence of `target`; higher is better.
 */
export function fuzzyScore(query: string, target: string): number | null {
  const q = query.toLowerCase().trim()
  const t = target.toLowerCase()
  if (!q) return 0
  let score = 0
  let ti = 0
  let streak = 0
  for (const ch of q) {
    const found = t.indexOf(ch, ti)
    if (found === -1) return null
    const atWordStart = found === 0 || /[\s\-_:]/.test(t[found - 1])
    streak = found === ti ? streak + 1 : 0
    score += 1 + streak * 2 + (atWordStart ? 3 : 0)
    ti = found + 1
  }
  // Prefer shorter targets when scores tie.
  return score - t.length * 0.01
}

/** Keep the items whose `key` fuzzy-matches `query`, best match first. */
export function fuzzyFilter<T>(query: string, items: T[], key: (item: T) => string): T[] {
  return items
    .map((item) => ({ item, score: fuzzyScore(query, key(item)) }))
    .filter((r): r is { item: T; score: number } => r.score !== null)
    .sort((a, b) => b.score - a.score)
    .map((r) => r.item)
}
