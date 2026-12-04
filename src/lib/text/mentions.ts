const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * How many times any of `names` appears in `text` as a whole word,
 * ignoring case ("Voss" matches "voss" but not "Vossberg"). Each mention
 * counts once: names are tried longest first, so "Captain Voss" is one
 * mention, not one of "Captain Voss" and another of its alias "Voss".
 * Used by the context engine, who-appears-where and the timeline's lanes.
 */
export function mentionCount(names: string[], text: string): number {
  if (!text) return 0
  const unique = [...new Set(names.map((n) => n.trim()).filter(Boolean))].sort((a, b) => b.length - a.length)
  if (unique.length === 0) return 0
  const re = new RegExp(`(?<![\\p{L}\\p{N}])(?:${unique.map(escapeRegExp).join('|')})(?![\\p{L}\\p{N}])`, 'giu')
  return text.match(re)?.length ?? 0
}
