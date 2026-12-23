/**
 * An entry's other names as one line of text to edit, and back again: "Mi,
 * the lantern-keeper". Commas part the names, unless one of them has a comma
 * in it ("Voss, Captain"); then semicolons do, so it stays whole.
 */

/** The names as a line to edit. */
export function namesToText(names: string[]): string {
  if (!names.some((n) => n.includes(','))) return names.join(', ')
  return names.length > 1 ? names.join('; ') : `${names[0]};`
}

/** The names in an edited line, without blanks or repeats. */
export function textToNames(text: string): string[] {
  const seen = new Set<string>()
  return text
    .split(text.includes(';') ? /[;\n]/ : /[,\n]/)
    .map((n) => n.trim().replace(/\s+/g, ' '))
    .filter((n) => n && !seen.has(n.toLowerCase()) && seen.add(n.toLowerCase()))
}
