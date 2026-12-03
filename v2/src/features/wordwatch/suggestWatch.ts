/**
 * The companion helping build the watch list. She's sent counts, never the
 * prose: the book's most used words and two-word phrases and its -ly adverbs
 * (each with how often it comes up), plus the list so far. What comes back is
 * only offered; nothing is added until the writer says so.
 */
import type { Project } from '@/domain/types'
import type { ChatMessage } from '@/features/ai/providers'
import { extractJson } from '@/features/proofread/proofread'
import { bookWords, cleanEntry, type BookWord } from './wordWatch'

/** One suggested entry and why it's worth watching. */
export interface WatchSuggestion {
  word: string
  why: string
}

/** Most suggestions read from a reply. */
const SUGGESTIONS_MAX = 12
/** Longest entry accepted, in words. */
const ENTRY_WORDS_MAX = 4

const line = (w: BookWord) => `${w.word} — ${w.count} (${w.per1000} per 1,000 words)`

/** The messages asking which of the book's frequent words are worth watching. */
export function watchMessages(project: Project): ChatMessage[] {
  const { words, phrases, adverbs, total } = bookWords(project, 50)
  const system = [
    'You help a novelist find the words they lean on: filler and crutch words, hedges, weak verbs, habitual phrases and tics that a reader would notice.',
    'You get counts of the most used words and phrases in their book, never the text. Pick the ones worth watching for this writer. Skip words that are simply needed (plain nouns of the story, ordinary verbs) unless they come up far more than usual.',
    "Don't suggest anything already on their list.",
    `Suggest up to ${SUGGESTIONS_MAX} words or short phrases.`,
    'Reply with only a JSON array and no other text. Each item: {"word": "the word or phrase, lower case", "why": "one short reason"}',
  ].join('\n')
  const user = [
    `The book: ${project.title.trim() || 'untitled'}, ${total.toLocaleString('en')} words.`,
    words.length ? `Most used words (not counting the commonest little words or names):\n${words.map(line).join('\n')}` : 'No words written yet.',
    phrases.length ? `Most used two-word phrases:\n${phrases.map(line).join('\n')}` : '',
    adverbs.length ? `Most used -ly adverbs:\n${adverbs.map(line).join('\n')}` : '',
    project.watchWords?.length ? `Already on their list: ${project.watchWords.join(', ')}` : '',
  ]
    .filter(Boolean)
    .join('\n\n')
  return [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ]
}

/**
 * Read the reply: tidied entries with their reasons, skipping ones already on
 * the list, repeats and anything longer than a short phrase. Throws when the
 * reply isn't JSON.
 */
export function parseWatchSuggestions(reply: string, project: Pick<Project, 'watchWords'>): WatchSuggestion[] {
  const data = extractJson(reply)
  const list = Array.isArray(data) ? data : []
  const taken = new Set(project.watchWords ?? [])
  const out: WatchSuggestion[] = []
  for (const item of list) {
    if (!item || typeof item !== 'object') continue
    const { word, why } = item as { word?: unknown; why?: unknown }
    if (typeof word !== 'string') continue
    const entry = cleanEntry(word)
    if (!entry || taken.has(entry) || entry.split(' ').length > ENTRY_WORDS_MAX) continue
    taken.add(entry)
    out.push({ word: entry, why: typeof why === 'string' ? why.trim() : '' })
    if (out.length === SUGGESTIONS_MAX) break
  }
  return out
}
