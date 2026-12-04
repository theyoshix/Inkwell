/**
 * Spotting names in prose: capitalised words and phrases ("Wren", "Captain
 * Voss", "the Glass Marsh") that look like people or places. Used to point out
 * names that aren't in the codex yet. A heuristic, tuned to stay quiet: a word
 * capitalised only because it starts a sentence must recur, and common
 * sentence openers, days, months and the like never count.
 */

/** What kind of thing a spotted name probably is, from how it's used. */
export type NameGuess = 'character' | 'location' | 'unknown'

/** A name found in the text. */
export interface SpottedName {
  /** As written, without a possessive ("Voss's" → "Voss"). */
  name: string
  /** How many times it appears. */
  count: number
  /** A guess from the words around it; the writer decides. */
  guess: NameGuess
}

/** Titles that make the next capitalised word a person (and stay part of the name). */
const TITLES = new Set([
  'captain', 'lady', 'lord', 'sir', 'dame', 'king', 'queen', 'prince', 'princess', 'duke', 'duchess', 'count', 'countess',
  'doctor', 'dr', 'mr', 'mrs', 'ms', 'miss', 'master', 'mistress', 'father', 'mother', 'sister', 'brother', 'aunt', 'uncle',
  'professor', 'general', 'commander', 'lieutenant', 'sergeant', 'admiral', 'bishop', 'saint', 'st', 'old', 'young',
])

/**
 * The letter a name's face shows: its first letter, skipping a leading title
 * and "the" ("Captain Voss" → "V", "The Glass Marsh" → "G").
 */
export function nameInitial(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  const first = words.find((w, i) => i === words.length - 1 || !(TITLES.has(w.toLowerCase().replace(/\.$/, '')) || w.toLowerCase() === 'the'))
  return (first ?? '').charAt(0).toUpperCase()
}

/** Words that come before places ("to Hollowmere", "in the Glass Marsh"). */
const PLACE_BEFORE = new Set(['in', 'at', 'to', 'from', 'into', 'toward', 'towards', 'through', 'across', 'near', 'past', 'beyond', 'reach', 'reached', 'leaves', 'left', 'entered', 'enters', 'crossed'])

/** Words that come after people ("Wren said", "asked Wren" is handled by the title/kind default). */
const PERSON_AFTER = new Set(['said', 'says', 'asked', 'asks', 'replied', 'whispered', 'shouted', 'smiled', 'nodded', 'laughed', 'sighed', 'frowned', 'muttered', 'thought', 'knew', 'felt', 'was', 'had', 'did', 'would', 'could'])

/**
 * Capitalised words that are almost never names on their own: sentence
 * openers, pronouns, days and months, interjections. Lower case.
 */
const NOT_NAMES = new Set(
  (
    'a an the and but or nor so yet for if then when while where why how what who whom whose which that this these those ' +
    'i me my mine we us our you your he him his she her it its they them their there here ' +
    'yes no not oh ah ok okay hey well now just still even only also maybe perhaps please thanks sorry ' +
    'after before as at by from in into of on onto over under with without through about above below between ' +
    'all any both each every few many most much none some such no one nothing something everything someone everyone ' +
    'once twice again always never sometimes later soon today tomorrow tonight yesterday ' +
    'monday tuesday wednesday thursday friday saturday sunday ' +
    'january february march april may june july august september october november december ' +
    'chapter part book prologue epilogue god mr mrs ms dr'
  ).split(' '),
)

/** Lower-case words that may sit inside a name ("Order of the Ash"). */
const JOINERS = new Set(['of', 'the', 'de', 'du', 'van', 'von', 'la', 'le'])

const WORD = /[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu
const isCap = (w: string) => /^\p{Lu}/u.test(w)
/** A word that's never a name: a common word, or a contraction ("I'm", "Don't"). */
const notName = (w: string) => NOT_NAMES.has(w.toLowerCase()) || /['’](m|ll|d|re|ve|t)$/iu.test(w)
const strip = (w: string) => w.replace(/['’]s$/u, '').replace(/['’-]+$/u, '')

interface Token {
  word: string
  /** Starts a sentence (or a line, or a quotation). */
  start: boolean
}

/** Words of the text, each marked when it opens a sentence. */
function tokenize(text: string): Token[] {
  const out: Token[] = []
  let last = 0
  let pendingStart = true
  for (const m of text.matchAll(WORD)) {
    const between = text.slice(last, m.index)
    if (/[.!?…:;\n"“”‘«»—–]/u.test(between)) pendingStart = true
    out.push({ word: m[0], start: pendingStart || out.length === 0 })
    pendingStart = false
    last = m.index + m[0].length
  }
  return out
}

/** Every word of `name`, lower case. */
const wordsOf = (name: string) => (name.toLowerCase().match(WORD) ?? []).map(strip)

/**
 * Whether a spotted name is already covered by a known name: the same words,
 * part of one ("Voss" for "Captain Voss"), or containing one ("Captain Voss"
 * when "Voss" is known).
 */
function isKnown(name: string, known: string[][]): boolean {
  const words = wordsOf(name)
  return known.some((k) => k.length > 0 && (words.every((w) => k.includes(w)) || k.every((w) => words.includes(w))))
}

/**
 * Names in `text` that none of `known` (codex names and aliases, and words
 * the writer said aren't names) covers. Most mentioned first.
 *
 * @example findNewNames('Wren ran to Hollowmere. "Wait," said Wren.', ['Hollowmere'])
 * // → [{ name: 'Wren', count: 2, guess: 'character' }]
 */
export function findNewNames(text: string, known: string[]): SpottedName[] {
  const knownWords = known.map(wordsOf)
  const tokens = tokenize(text)
  const found = new Map<string, { name: string; count: number; midSentence: boolean; person: number; place: number }>()

  for (let i = 0; i < tokens.length; i++) {
    if (!isCap(tokens[i].word)) continue
    // Gather the run: capitalised words, with joiners between them ("Order of the Ash").
    let j = i
    const run: string[] = [tokens[i].word]
    while (j + 1 < tokens.length && !tokens[j + 1].start) {
      const next = tokens[j + 1].word
      if (isCap(next)) {
        run.push(next)
        j++
      } else {
        // Up to two joiners ("of", "of the") and then a capitalised word, or the run ends.
        let k = j + 1
        while (k < j + 3 && k < tokens.length && JOINERS.has(tokens[k].word) && !tokens[k].start) k++
        if (k === j + 1 || k >= tokens.length || tokens[k].start || !isCap(tokens[k].word)) break
        run.push(...tokens.slice(j + 1, k + 1).map((t) => t.word))
        j = k
      }
    }
    const start = tokens[i].start
    const before = tokens[i - 1]?.word.toLowerCase()
    const after = tokens[j + 1]?.word.toLowerCase()
    i = j

    // Drop words that only look capitalised because of where they sit: a sentence-opening "The", "When"…
    let words = run.map(strip)
    while (words.length && notName(words[0])) words = words.slice(1)
    while (words.length && JOINERS.has(words[words.length - 1])) words = words.slice(0, -1)
    if (words.length === 0 || words.every((w) => notName(w) || TITLES.has(w.toLowerCase()))) continue
    if (words.length === 1 && words[0].length < 2) continue
    const name = words.join(' ')
    if (isKnown(name, knownWords)) continue

    const key = name.toLowerCase()
    const titled = TITLES.has(words[0].toLowerCase()) && words.length > 1
    const entry = found.get(key) ?? { name, count: 0, midSentence: false, person: 0, place: 0 }
    entry.count++
    // An opening word that was trimmed ("The Glass Marsh") still counts as mid-sentence: the rest is capitalised by choice.
    if (!start || words.length < run.length) entry.midSentence = true
    if (titled || (after && PERSON_AFTER.has(after))) entry.person++
    if (before && PLACE_BEFORE.has(before)) entry.place++
    if (before === 'the' && !titled) entry.place += 0.5
    found.set(key, entry)
  }

  return [...found.values()]
    // Only ever at the start of a sentence: it has to come up again before it counts.
    .filter((e) => e.midSentence || e.count >= 2)
    .map((e) => ({
      name: e.name,
      count: e.count,
      guess: e.person > e.place ? 'character' : e.place > e.person ? 'location' : 'unknown',
    }) satisfies SpottedName)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
}
