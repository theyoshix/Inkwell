const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * How many times any of `names` appears in `text` as a whole word,
 * ignoring case ("Voss" matches "voss" but not "Vossberg").
 * Used by the context engine and the timeline's character lanes.
 */
export function mentionCount(names: string[], text: string): number {
  if (!text) return 0
  let total = 0
  for (const name of names) {
    if (!name.trim()) continue
    const re = new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(name.trim())}(?![\\p{L}\\p{N}])`, 'giu')
    total += text.match(re)?.length ?? 0
  }
  return total
}
