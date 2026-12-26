/**
 * The offline thesaurus's data: Open English WordNet, cut down by
 * scripts/thesaurus.py to one packed file that comes with Inkwell. Read the
 * first time a word is looked up, then kept.
 *
 * Unpacked, it's four parts split by a line of `===`:
 * 1. The licence, which has to travel with the data.
 * 2. Meanings, one per line and numbered from 0. Tab-separated: part of
 *    speech (n, v, a, r); the definition; its words (`;` between, `~` after
 *    an American spelling, `^` after a British one); the numbers of meanings
 *    close to it; of broader ones; and its opposites, as words.
 * 3. Words: each with the numbers of its meanings, commonest first.
 * 4. Irregular forms: word, part of speech, forms.
 */
import { gunzipSync, strFromU8 } from 'fflate'
import dataUrl from '@/assets/thesaurus/thesaurus.bin?url&no-inline'

/** Noun, verb, adjective or adverb. */
export type PartOfSpeech = 'n' | 'v' | 'a' | 'r'

/** The data, ready to look things up in. Meanings are read from their lines only as needed. */
export interface WordData {
  licence: string
  /** Each meaning's line. */
  meanings: string[]
  /** Word to its meanings' numbers, commonest first. */
  words: Map<string, number[]>
  /** "word|pos" to its irregular forms. */
  forms: Map<string, string[]>
  /** An irregular form to the words it may be a form of ("went" to go). */
  formOf: Map<string, { word: string; pos: PartOfSpeech }[]>
  /** Meanings that are kinds of this one ("stroll" of "walk"), or that name it as close. */
  narrower: Map<number, number[]>
  closeTo: Map<number, number[]>
}

/** One meaning, read from its line. */
export interface Meaning {
  pos: PartOfSpeech
  definition: string
  words: { word: string; spelling?: 'us' | 'uk' }[]
  close: number[]
  broader: number[]
  opposites: string[]
}

const numbers = (field: string | undefined) => (field ? field.split(' ').map(Number) : [])

/** Read one meaning. */
export function meaningAt(data: Pick<WordData, 'meanings'>, n: number): Meaning {
  const [pos, definition, words, close, broader, opposites] = data.meanings[n].split('\t')
  return {
    pos: pos as PartOfSpeech,
    definition,
    words: words.split(';').map((w) => (w.endsWith('~') ? { word: w.slice(0, -1), spelling: 'us' } : w.endsWith('^') ? { word: w.slice(0, -1), spelling: 'uk' } : { word: w })),
    close: numbers(close),
    broader: numbers(broader),
    opposites: opposites ? opposites.split(';') : [],
  }
}

const addTo = <K, V>(map: Map<K, V[]>, key: K, value: V) => {
  const list = map.get(key)
  if (list) list.push(value)
  else map.set(key, [value])
}

/** Index the unpacked text. */
export function readWordData(text: string): WordData {
  const [licence, meaningLines, wordLines, formLines] = text.split('\n===\n')
  const meanings = meaningLines.split('\n')
  const narrower: WordData['narrower'] = new Map()
  const closeTo: WordData['closeTo'] = new Map()
  meanings.forEach((line, n) => {
    const fields = line.split('\t')
    for (const c of numbers(fields[3])) addTo(closeTo, c, n)
    for (const b of numbers(fields[4])) addTo(narrower, b, n)
  })
  const words: WordData['words'] = new Map()
  for (const line of wordLines.split('\n')) {
    const tab = line.indexOf('\t')
    words.set(line.slice(0, tab), numbers(line.slice(tab + 1)))
  }
  const forms: WordData['forms'] = new Map()
  const formOf: WordData['formOf'] = new Map()
  for (const line of formLines.split('\n')) {
    if (!line) continue
    const [word, pos, list] = line.split('\t')
    forms.set(`${word}|${pos}`, list.split(' '))
    for (const f of list.split(' ')) addTo(formOf, f, { word, pos: pos as PartOfSpeech })
  }
  return { licence, meanings, words, forms, formOf, narrower, closeTo }
}

let loading: Promise<WordData> | null = null

/** The thesaurus's data, read once. Throws if the file can't be read (and tries again next time). */
export function loadWordData(): Promise<WordData> {
  loading ??= fetch(dataUrl)
    .then(async (r) => {
      if (!r.ok) throw new Error(`The thesaurus couldn't be read (${r.status}).`)
      return readWordData(strFromU8(gunzipSync(new Uint8Array(await r.arrayBuffer()))))
    })
    .catch((err: unknown) => {
      loading = null
      throw err
    })
  return loading
}
