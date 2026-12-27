/** What the thesaurus adds: which made-up words are real English ones, and words that mean the same. */
import { meaningAt, type WordData } from '@/features/thesaurus/data'

/** Everyday words the thesaurus doesn't list (it has nouns, verbs, adjectives and adverbs only). */
const SMALL = new Set('the and but for nor yet you she her him his hers its they them their our ours your who whom whose what which this that these those with from into onto upon out off are was were been has had have does did not can could will would shall should may might must than then when where why how any all each both few more most other some such own too very just if because while until about against between through during before after above below under again once'.split(' '))

/** Whether a word is an English one already, so it would read as that. */
export function isEnglishWord(word: string, data: WordData | null): boolean {
  const w = word.toLowerCase()
  return SMALL.has(w) || !!data && (data.words.has(w) || data.formOf.has(w))
}

/** Words that mean the same as one, in its commonest meanings. */
export function sameMeaning(word: string, data: WordData | null): ReadonlySet<string> {
  const ids = data?.words.get(word)?.slice(0, 3) ?? []
  return new Set(ids.flatMap((id) => meaningAt(data!, id).words.map((w) => w.word.toLowerCase())))
}
