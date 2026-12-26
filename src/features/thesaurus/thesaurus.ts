/**
 * Looking a word up: its meanings, and for each the words that could take its
 * place, in the form it has on the page.
 */
import { meaningAt, type PartOfSpeech, type WordData } from './data'
import { inflect, readingsOf, type Reading } from './wordForms'

/** One way of putting it: a word in the form the sentence needs, and as the thesaurus has it. */
export interface Synonym {
  text: string
  word: string
}

/** A meaning of the word, with other words for it. */
export interface Sense {
  key: string
  pos: PartOfSpeech
  definition: string
  /** Words with this very meaning. */
  same: Synonym[]
  /** Words near it. */
  close: Synonym[]
  /** Kinds of it, so more exact: stroll, for walk. */
  exact: Synonym[]
  /** Other kinds of the same thing (murmur, for whisper): not the same meaning, so only given when there's little else, and only for verbs (kinds of noun have less in common: ribs and shelves). */
  related: Synonym[]
  /** What it's a kind of. */
  broader: Synonym[]
  opposites: Synonym[]
}

/** What each part of speech is called. */
export const POS_NAME: Record<PartOfSpeech, string> = { n: 'noun', v: 'verb', a: 'adjective', r: 'adverb' }

/** Most words listed under one heading. */
export const LIST_MAX = 60
/** With fewer words than this for a meaning, related ones are given too. */
const FEW = 6
/** Most related words, and the most kinds a thing can have for them to have much in common. */
const RELATED_MAX = 20
const KINDS_MAX = 90

/**
 * Every meaning a word on the page may have, with other words for it; empty
 * when the thesaurus doesn't know it.
 * @param around - The text before and after it, for its form ("had walked") and likeliest meaning.
 * @param spelling - The book's; words only spelled the other way are left out.
 */
export function lookUp(data: WordData, onPage: string, around: { before?: string; after?: string } = {}, spelling: 'us' | 'uk' = 'us'): Sense[] {
  const readings = readingsOf(data, onPage, around.before, around.after)
  const senses = readings.flatMap((r) => sensesOf(data, r, spelling))
  // Meanings with nothing else to say help nobody.
  return senses.filter((s) => s.same.length || s.close.length || s.exact.length || s.related.length || s.broader.length || s.opposites.length)
}

function sensesOf(data: WordData, { word, pos, form }: Reading, spelling: 'us' | 'uk'): Sense[] {
  return (data.words.get(word) ?? []).flatMap((n) => {
    const meaning = meaningAt(data, n)
    if (meaning.pos !== pos) return []
    const taken = new Set([word])
    const list = (words: string[]): Synonym[] => {
      const fresh = [...new Set(words)].filter((w) => !taken.has(w))
      for (const w of fresh) taken.add(w)
      return fresh.slice(0, LIST_MAX).map((w) => ({ word: w, text: inflect(data, w, pos, form, spelling) }))
    }
    const wordsOf = (ids: number[]) => ids.flatMap((id) => meaningAt(data, id).words.filter((w) => !w.spelling || w.spelling === spelling).map((w) => w.word))
    /** Single words first, then those that mostly mean this ("stroll" before "process"), then the ones with more meanings: the commoner, as near as the data can say. */
    const bestFirst = (ids: number[]) =>
      ids
        .flatMap((id) => wordsOf([id]).map((w) => {
          const own = (data.words.get(w) ?? []).filter((m) => data.meanings[m].startsWith(pos))
          return { w, phrase: Number(w.includes(' ')), rank: own.indexOf(id), uses: own.length }
        }))
        .sort((a, b) => a.phrase - b.phrase || a.rank - b.rank || b.uses - a.uses)
        .map((x) => x.w)
    // Adjectives gather round a central one (happy: glad, elated…): its circle is close too.
    const near = [...meaning.close, ...(data.closeTo.get(n) ?? [])]
    const circle = pos === 'a' && meaning.close.length === 1 ? (data.closeTo.get(meaning.close[0]) ?? []).filter((id) => id !== n) : []
    const opposites = meaning.opposites.length || pos !== 'a' ? meaning.opposites : meaning.close.flatMap((id) => meaningAt(data, id).opposites)
    const same = list(wordsOf([n]))
    const close = list([...wordsOf(near), ...bestFirst(circle)])
    const exact = list(bestFirst(data.narrower.get(n) ?? []))
    const broader = list(wordsOf(meaning.broader))
    const kinds = pos === 'v' && same.length + close.length + exact.length < FEW ? meaning.broader.map((b) => data.narrower.get(b) ?? []).filter((k) => k.length <= KINDS_MAX) : []
    return [
      {
        key: `${word}:${n}`,
        pos,
        definition: meaning.definition,
        same,
        close,
        exact,
        related: list(bestFirst(kinds.flat().filter((id) => id !== n))).slice(0, RELATED_MAX),
        broader,
        opposites: list(opposites),
      },
    ]
  })
}
