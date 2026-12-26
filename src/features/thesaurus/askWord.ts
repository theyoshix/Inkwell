/**
 * Asking the companion which word fits: she chooses only from the
 * thesaurus's own words for it, for the sentence, whoever is speaking and the
 * book's house style. The pure parts: the prompt and reading the reply.
 */
import type { ChatMessage } from '@/features/ai/providers'
import { extractJson } from '@/features/proofread/proofread'
import { POS_NAME, type Sense } from './thesaurus'

/** What the companion is told about the word's place in the book. */
export interface WordPlace {
  before: string
  word: string
  after: string
  /** Who's speaking, when it's in dialogue. */
  speaker?: { name: string; about: string }
  /** The house style, one rule a line. */
  style: string[]
}

/** One word she'd use, and why. */
export interface WordPick {
  text: string
  why: string
  /** She'd leave the word that's there. */
  keep: boolean
}

/** Most picks shown. */
export const PICKS_MAX = 3
/** Most meanings, and words of each, sent. */
const SENSES_MAX = 12
const WORDS_MAX = 45

const wordsOf = (s: Sense) => [...s.same, ...s.close, ...s.exact, ...s.related, ...s.broader].map((w) => w.text)

/** The messages asking which of the listed words fits. */
export function askWordMessages(place: WordPlace, senses: Sense[]): ChatMessage[] {
  const system = [
    'You help a novelist choose a word. You get a sentence with one word in [[double brackets]], and a thesaurus entry for it.',
    `Work out which meaning the sentence uses. Then choose up to ${PICKS_MAX} words, best first, only from the lists given, spelled exactly as listed.`,
    'Each must fit the sentence as it stands: its grammar, its tone, its rhythm and who is speaking. A plain word that fits beats a showy one.',
    `If the word that's there is already the best, list it first and say why. If nothing else fits, list only that.`,
    'Reply with only a JSON array and no other text. Each item: {"word": "the word", "why": "one short sentence: what it does here that the others don\'t"}',
  ].join('\n')
  const user = [
    `The sentence: ${place.before}[[${place.word}]]${place.after}`,
    place.speaker ? `Spoken by ${place.speaker.name}, so it has to be a word they'd say.${place.speaker.about ? ` ${place.speaker.about}` : ''}` : '',
    place.style.length ? `The book's house style:\n${place.style.join('\n')}` : '',
    `Thesaurus entry for "${place.word}":`,
    ...senses.slice(0, SENSES_MAX).map((s, i) => `${i + 1}. (${POS_NAME[s.pos]}) ${s.definition}: ${wordsOf(s).slice(0, WORDS_MAX).join(', ')}`),
  ].filter(Boolean)
  return [
    { role: 'system', content: system },
    { role: 'user', content: user.join('\n') },
  ]
}

/**
 * Read the reply, keeping only words the thesaurus listed (or the one that's
 * there): she picks, she doesn't invent.
 * @throws if no JSON can be found at all.
 */
export function parseWordPicks(reply: string, word: string, senses: Sense[]): WordPick[] {
  const data = extractJson(reply)
  const list = Array.isArray(data) ? data : data && typeof data === 'object' && 'word' in data ? [data] : []
  const known = new Map(senses.flatMap(wordsOf).map((t) => [t.toLowerCase(), t]))
  const own = word.toLowerCase()
  const seen = new Set<string>()
  const out: WordPick[] = []
  for (const item of list) {
    const o = item && typeof item === 'object' ? (item as Record<string, unknown>) : {}
    const key = typeof o.word === 'string' ? o.word.trim().replace(/^["'“[]+|["'”.\]]+$/g, '').toLowerCase() : ''
    const text = key === own ? word : known.get(key)
    if (!text || seen.has(key)) continue
    seen.add(key)
    out.push({ text, why: typeof o.why === 'string' ? o.why.trim() : '', keep: key === own })
    if (out.length === PICKS_MAX) break
  }
  return out
}
