/**
 * Completing codex names as you type: "Vo" offers "Voss", "Captain V" offers
 * "Captain Voss". Pure; the editor extension (nameAutocompleteExtension.ts)
 * shows the rest as faint text and Tab accepts it.
 *
 * Only names that start with a capital are offered, and only once the typed
 * part starts with that capital and is at least two letters, so ordinary
 * lowercase words never trigger a suggestion.
 */

/** A suggestion: the full name and the part still to type. */
export interface Completion {
  name: string
  rest: string
}

/** Letters typed before a suggestion is offered. */
const MIN_TYPED = 2

const isLetter = (ch: string | undefined) => !!ch && /[\p{L}\p{N}'’-]/u.test(ch)
const isUpper = (ch: string) => ch !== ch.toLowerCase()

/** The names worth completing: capitalised, longer than what triggers a suggestion, each once. */
export function completableNames(names: string[]): string[] {
  return [...new Set(names.map((n) => n.trim()).filter((n) => n.length > MIN_TYPED && isUpper(n[0])))]
}

/**
 * The best completion for the text just before the cursor, or null. The typed
 * part must start a word, match the start of a name exactly (capital
 * included), and leave something to add. Of several, the longest typed match
 * wins ("Captain V" → "Captain Voss" over "V…"), then the shortest name.
 */
export function completionFor(before: string, names: string[]): Completion | null {
  let best: { name: string; typed: number } | null = null
  for (const name of names) {
    // Try each length of the name's start that the text before the cursor ends with.
    for (let typed = Math.min(name.length - 1, before.length); typed >= MIN_TYPED; typed--) {
      const tail = before.slice(before.length - typed)
      if (tail !== name.slice(0, typed)) continue
      // It has to start a word: no letter just before it.
      if (isLetter(before[before.length - typed - 1])) continue
      if (!best || typed > best.typed || (typed === best.typed && name.length < best.name.length)) best = { name, typed }
      break
    }
  }
  return best ? { name: best.name, rest: best.name.slice(best.typed) } : null
}
