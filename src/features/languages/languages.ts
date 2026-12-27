/**
 * Languages of the story's world: sounds and syllable shapes make words that
 * belong together, and a dictionary says what they mean. The pure parts:
 * making words, changing a language, and finding its words in text. Grammar
 * stays as the writer's notes.
 */
import { newId, type Id, type Language, type LanguageSounds, type LanguageWord, type Project } from '@/domain/types'
import { createNameMatcher } from '@/features/ai/references'
import { COMMON_MEANINGS } from './commonMeanings'

/** Sounds to start a new language from. */
export const SOUND_SETS: readonly { id: string; label: string; sounds: LanguageSounds }[] = [
  { id: 'soft', label: 'Soft and flowing', sounds: sounds('l r n m s v th f y', 'a e i o ia', 'n l r s', 'CV CVF VF', [2, 3]) },
  { id: 'harsh', label: 'Harsh and heavy', sounds: sounds('k g r d t z kr gr dr b', 'a u o', 'k g rk z r gh d', 'CVF CV', [1, 2]) },
  { id: 'clipped', label: 'Short and clipped', sounds: sounds('t k p sh n ch h j', 'i a e u', 'n t k', 'CVF CV', [1, 2]) },
  { id: 'open', label: 'Open, all vowels', sounds: sounds('k m n l h p w t', 'a i o u e', '', 'CV CV V', [2, 4]) },
  { id: 'old', label: 'Old and cold', sounds: sounds('h s v th r f st sk br hr g', 'a e o i y ei', 'n r rn ld st m lf nd', 'CVF CV', [1, 2]) },
  { id: 'hissing', label: 'Hissing', sounds: sounds('s x z ss sh ts h v', 'i a e u', 's th x ss', 'CVF CV VF', [1, 3]) },
]

function sounds(consonants: string, vowels: string, endings: string, shapes: string, syllables: [number, number]): LanguageSounds {
  return { consonants: parseSounds(consonants), vowels: parseSounds(vowels), endings: parseSounds(endings), shapes: parseSounds(shapes), syllables }
}

/** Sounds as typed ("t k th") to a list. One typed twice stays twice: it's meant to come up more. */
export function parseSounds(text: string): string[] {
  return text.split(/[\s,]+/).filter(Boolean)
}

/** Syllable shapes as typed, keeping those that can be used: letters C, V and F, with a vowel. */
export function parseShapes(text: string): string[] {
  return parseSounds(text.toUpperCase()).filter((s) => /^[CVF]{1,6}$/.test(s) && s.includes('V'))
}

/** Most syllables in a word. */
export const SYLLABLES_MAX = 5
/** Shortest word made up. Shorter ones aren't found in the prose (they'd turn up inside everything). */
const WORD_MIN = 3
const WORD_MAX = 16

/** One of a list, the earlier ones more often: the first sounds typed are the ones the language is known by. */
function pick(list: readonly string[], random: () => number): string {
  if (!list.length) return ''
  const weights = list.map((_, i) => 1 / (i + 3))
  let at = random() * weights.reduce((a, b) => a + b, 0)
  for (let i = 0; i < list.length; i++) if ((at -= weights[i]) < 0) return list[i]
  return list[list.length - 1]
}

/** One word of so many syllables, by the sounds alone. */
function wordOf(s: LanguageSounds, syllables: number, random: () => number): string {
  let word = ''
  for (let i = 0; i < syllables; i++) {
    for (const c of pick(s.shapes, random)) word += pick(c === 'V' ? s.vowels : c === 'F' && s.endings.length ? s.endings : s.consonants, random)
  }
  return word
}

/** A mouthful: the same letter three times running, or four vowels. */
export const isMouthful = (word: string): boolean => /(\p{L})\1\1|[aeiouy]{4}/iu.test(word)

/** A mouthful, or too long or short to be a word here. */
const awkward = (word: string) => isMouthful(word) || [...word].length < WORD_MIN || word.length > WORD_MAX

/**
 * Make words up from a language's sounds, all different.
 * @param options.refuse - Words not to make: ones there already, real English ones.
 * @param options.least - Fewest syllables, over the language's own.
 * @returns Up to `count`; fewer when its sounds can't make that many.
 */
export function makeWords(s: LanguageSounds, count: number, { refuse, least = 1, random = Math.random }: { refuse?: (word: string) => boolean; least?: number; random?: () => number } = {}): string[] {
  const out: string[] = []
  if (!s.vowels.length || !s.shapes.length) return out
  const seen = new Set<string>()
  const [from, to] = s.syllables
  const low = Math.min(Math.max(from, least), SYLLABLES_MAX)
  const high = Math.max(low, to)
  // Few sounds run out of short words: after a run of misses, go a syllable longer.
  let longer = 0
  let misses = 0
  while (out.length < count && low + longer <= SYLLABLES_MAX) {
    const syllables = Math.min(SYLLABLES_MAX, low + longer + Math.floor(random() ** 1.5 * (high - low + 1)))
    const word = wordOf(s, syllables, random)
    if (awkward(word) || seen.has(word.toLowerCase()) || refuse?.(word)) {
      if (++misses > 60) [longer, misses] = [longer + 1, 0]
      continue
    }
    misses = 0
    seen.add(word.toLowerCase())
    out.push(word)
  }
  return out
}

/** A new language with the sounds of one of the sets. */
export function newLanguage(name: string, soundSet: string): Language {
  const set = SOUND_SETS.find((s) => s.id === soundSet) ?? SOUND_SETS[0]
  return { id: newId('lang'), name: name.trim(), sounds: structuredClone(set.sounds), words: [], notes: '' }
}

/** Why a language can't have this name, or null. */
export function languageNameProblem(languages: readonly Language[], name: string, own?: Id): string | null {
  const key = name.trim().toLowerCase()
  if (!key) return 'Give the language a name.'
  return languages.some((l) => l.id !== own && l.name.toLowerCase() === key) ? 'There’s already a language with that name.' : null
}

/** The project with one language changed (or taken out, when `fn` returns null). */
export function changeLanguage(project: Project, id: Id, fn: (language: Language) => Language | null): Project {
  const languages = (project.languages ?? []).flatMap((l) => (l.id === id ? (fn(l) ?? []) : [l]))
  return { ...project, languages: languages.length ? languages : undefined }
}

/** The project with a new language, last. */
export function addLanguage(project: Project, language: Language): Project {
  return { ...project, languages: [...(project.languages ?? []), language] }
}

/** A language with more words. */
export function withWords(language: Language, words: { word: string; meaning: string }[]): Language {
  return { ...language, words: [...language.words, ...words.map((w): LanguageWord => ({ id: newId('w'), word: w.word.trim(), meaning: w.meaning.trim() }))] }
}

/** What a word means, one by one: "river, stream" is both. Without "to", "the" or "a", lower case. */
export function meaningsOf(meaning: string): string[] {
  return meaning.split(/[,;]/).map((m) => m.trim().toLowerCase().replace(/^(to|the|an?) (?=\p{L})/u, '')).filter(Boolean)
}

/** The common meanings a language has no word for yet, of one group or all of them. */
export function missingMeanings(language: Language, group: string = 'all'): string[] {
  const has = new Set(language.words.flatMap((w) => meaningsOf(w.meaning)))
  return COMMON_MEANINGS.filter((g) => group === 'all' || g.id === group).flatMap((g) => g.meanings).filter((m) => !has.has(meaningsOf(m)[0]))
}

/**
 * The language's words for a meaning: exactly it first, then for a word that means the same.
 * @param same - Words meaning the same as one (from the thesaurus), when known.
 */
export function wordsFor(language: Language, meaning: string, same: (word: string) => ReadonlySet<string> = () => new Set()): LanguageWord[] {
  const asked = meaningsOf(meaning)
  if (!asked.length) return []
  const exact = language.words.filter((w) => meaningsOf(w.meaning).some((m) => asked.includes(m)))
  const alike = new Set(asked.flatMap((a) => [...same(a)]))
  return [...exact, ...language.words.filter((w) => !exact.includes(w) && meaningsOf(w.meaning).some((m) => alike.has(m)))]
}

/** One of the story's own words, found somewhere. */
export interface FoundWord {
  language: Language
  word: LanguageWord
}

/** Every entry spelled like this, in any of the languages. */
export function lookUpWord(languages: readonly Language[] | undefined, spelled: string): FoundWord[] {
  const key = spelled.trim().toLowerCase()
  return (languages ?? []).flatMap((language) => language.words.filter((w) => w.word.toLowerCase() === key).map((word) => ({ language, word })))
}

let compiled: { languages: readonly Language[] | undefined; match: ReturnType<typeof createNameMatcher> } | null = null

/** Where the languages' words are in a text, as whole words. */
export function wordPlaces(languages: readonly Language[] | undefined, text: string): { from: number; to: number }[] {
  let ready = compiled
  if (!ready || ready.languages !== languages) {
    // By spelling, so two entries spelled the same are one target.
    const spelled = [...new Set((languages ?? []).flatMap((l) => l.words.map((w) => w.word.toLowerCase())))]
    ready = compiled = { languages, match: createNameMatcher(spelled.map((w) => ({ id: w, kind: 'lore', names: [w] }))) }
  }
  return ready.match(text)
}

/** How often each word is used in a text, by its spelling in lower case. */
export function wordUses(languages: readonly Language[] | undefined, text: string): Map<string, number> {
  const uses = new Map<string, number>()
  for (const { from, to } of wordPlaces(languages, text)) {
    const word = text.slice(from, to).toLowerCase()
    uses.set(word, (uses.get(word) ?? 0) + 1)
  }
  return uses
}

/** Most words explained to the companion in one request. */
const EXPLAINED_MAX = 30

/** The words in a text and what they mean, in a line for the companion; empty when there are none. */
export function wordsExplained(languages: readonly Language[] | undefined, text: string): string {
  const found = [...wordUses(languages, text).keys()].flatMap((w) => lookUpWord(languages, w)).filter((f) => f.word.meaning)
  return found.length ? `Words here from the story's own languages: ${found.slice(0, EXPLAINED_MAX).map((f) => `${f.word.word} (${f.language.name}: ${f.word.meaning})`).join('; ')}.` : ''
}
