/**
 * Word watch: finding the words a writer leans on, all on this computer.
 *
 * Five kinds of mark, each one optional:
 * - `style`: spellings the book's house style avoids ("gray" where it prefers "grey").
 * - `list`: words and phrases on the book's own watch list ("just", "began to").
 * - `adverb`: words ending in -ly that are adverbs (a list of common -ly
 *   adjectives and nouns, like "lovely" or "family", is left alone).
 * - `overused`: content words a chapter uses far more often than usual.
 * - `opening`: sentences in a row that start with the same word.
 *
 * Everything works on blocks of text (paragraphs), so the editor can turn the
 * hits into marks and the dialog can count them. Names from the codex are
 * never flagged as adverbs or as overused.
 */
import type { JSONContent } from '@tiptap/react'
import type { Project } from '@/domain/types'
import { docToText } from '@/lib/text/words'

/** The kinds of thing word watch can mark. */
export type WatchKind = 'style' | 'list' | 'adverb' | 'overused' | 'opening'

/** Every kind, in the order they're shown. */
export const WATCH_KINDS: { kind: WatchKind; label: string }[] = [
  { kind: 'style', label: 'Spellings your house style avoids' },
  { kind: 'list', label: 'Words on your list' },
  { kind: 'adverb', label: 'Adverbs ending in -ly' },
  { kind: 'overused', label: 'Words a chapter uses a lot' },
  { kind: 'opening', label: 'Sentences in a row that start the same way' },
]

/** One marked stretch of a block. */
export interface WatchHit {
  /** Which block (paragraph) it's in. */
  block: number
  /** Character offsets inside that block. */
  from: number
  to: number
  kind: WatchKind
  /** The word or phrase as it's counted (lower case). */
  word: string
  /** What the mark means, for its tooltip. */
  tip: string
}

/** What to look for. */
export interface WatchOptions {
  /** The book's watch list. */
  list?: readonly string[]
  /** The house style's preferred spellings: each `not` is marked, pointing to its `use`. */
  prefer?: readonly { use: string; not: readonly string[] }[]
  /** Kinds turned off. */
  off?: readonly WatchKind[]
  /** Words never flagged as adverbs or overused (codex names, lower case). */
  names?: ReadonlySet<string>
}

/** A word with its offsets in a block. */
interface Token {
  word: string
  key: string
  from: number
  to: number
}

const WORD_RE = /\p{L}+(?:['’]\p{L}+)*/gu

/** Lower case, with curly apostrophes made straight. */
export const watchKey = (word: string) => word.toLowerCase().replace(/’/g, "'")

function tokens(text: string): Token[] {
  const out: Token[] = []
  for (const m of text.matchAll(WORD_RE)) out.push({ word: m[0], key: watchKey(m[0]), from: m.index, to: m.index + m[0].length })
  return out
}

/**
 * Common function words: never "overused", however often they come up.
 * Crutch words (just, very, really, still, even, then…) are left out of it on purpose.
 */
const STOP = new Set(
  `a about above after again against all also am an and any are aren't as at be because been before being below between both but by can can't could couldn't did didn't do does doesn't doing don't down during each ever every few for from further get got had hadn't has hasn't have haven't having he he'd he'll he's her here hers herself him himself his how i i'd i'll i'm i've if in into is isn't it it's its itself let's me more most much must my myself no nor not now of off on once one or other our ours ourselves out over own same she she'd she'll she's should shouldn't so some such than that that's the their theirs them themselves there there's these they they'd they'll they're they've this those through to too under until up upon us was wasn't we we'd we'll we're we've were weren't what what's when where which while who whom why will with won't would wouldn't yet you you'd you'll you're you've your yours yourself yourselves said says say asked ask oh yes yeah okay`.split(' '),
)

/** Words ending in -ly that aren't adverbs (or are too plain to flag). */
const NOT_ADVERBS = new Set(
  `only early family reply apply supply imply comply rely ally fly holy ugly july belly bully jelly lily rally silly lonely lovely friendly likely unlikely deadly costly elderly curly chilly hilly oily jolly folly sly butterfly dragonfly assembly anomaly monopoly melancholy gully tally sully holly bubbly cuddly smelly wobbly prickly crinkly sickly ghastly ghostly ungainly comely homely kindly lively lowly manly orderly portly scholarly stately surly timely worldly heavenly beastly bodily brotherly cowardly courtly daily weekly monthly yearly hourly nightly quarterly fly-by italy emily kelly molly polly sally billy dolly wily shapely gentlemanly unruly`.split(' '),
)

const ARTICLES = new Set(['the', 'a', 'an'])

/** An -ly word that is (most likely) an adverb. */
export function isAdverb(key: string): boolean {
  return key.length >= 5 && key.endsWith('ly') && !NOT_ADVERBS.has(key)
}

/** A chapter must use a word at least this many times before it's "a lot"… */
const OVERUSED_MIN = 5
/** …and at least this often per 1,000 words. */
const OVERUSED_PER_1000 = 4
/** At most this many overused words are marked per chapter (the most frequent). */
const OVERUSED_MAX = 6

/** Words counted for "overused": not function words, not names, three letters or more. */
const countable = (key: string, names?: ReadonlySet<string>) => key.length >= 3 && !STOP.has(key) && !names?.has(key)

/** How many times each countable word is used, and how many words there are in all. */
export function wordCounts(blocks: readonly string[], names?: ReadonlySet<string>): { counts: Map<string, number>; total: number } {
  const counts = new Map<string, number>()
  let total = 0
  for (const text of blocks) {
    for (const t of tokens(text)) {
      total++
      if (countable(t.key, names)) counts.set(t.key, (counts.get(t.key) ?? 0) + 1)
    }
  }
  return { counts, total }
}

/** The words a stretch of text uses far more than usual, most used first. */
export function overusedWords(blocks: readonly string[], names?: ReadonlySet<string>, skip?: ReadonlySet<string>): { word: string; count: number }[] {
  const { counts, total } = wordCounts(blocks, names)
  if (!total) return []
  return [...counts]
    .filter(([w, n]) => n >= OVERUSED_MIN && (n * 1000) / total >= OVERUSED_PER_1000 && !isAdverb(w) && !skip?.has(w))
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, OVERUSED_MAX)
    .map(([word, count]) => ({ word, count }))
}

/** Matches one watch-list entry as whole words, any case, any run of spaces, either apostrophe. */
function entryPattern(entry: string): RegExp | null {
  const words = entry.trim().split(/\s+/).filter(Boolean)
  if (!words.length) return null
  const body = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/['’]/g, "['’]")).join('\\s+')
  return new RegExp(`(?<![\\p{L}'’])${body}(?![\\p{L}'’])`, 'giu')
}

/** Tidy a watch-list entry: trimmed, single-spaced, lower case. Empty when there's nothing to watch. */
export function cleanEntry(entry: string): string {
  return watchKey(entry.trim().replace(/\s+/g, ' ')).replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '')
}

// Compiled patterns per version of the list.
let compiled: { list: readonly string[]; patterns: { key: string; re: RegExp }[] } | null = null
function patternsFor(list: readonly string[]) {
  if (compiled?.list !== list) {
    const patterns = [...new Set(list.map(cleanEntry).filter(Boolean))].flatMap((key) => {
      const re = entryPattern(key)
      return re ? [{ key, re }] : []
    })
    compiled = { list, patterns }
  }
  return compiled.patterns
}

/** Sentence starts in a block: the offset of each sentence's first word. */
function sentenceStarts(text: string): Token[] {
  const out: Token[] = []
  let expectStart = true
  const re = /\p{L}+(?:['’]\p{L}+)*|[.!?…]+/gu
  for (const m of text.matchAll(re)) {
    if (/^[.!?…]+$/u.test(m[0])) {
      expectStart = true
      continue
    }
    if (expectStart) out.push({ word: m[0], key: watchKey(m[0]), from: m.index, to: m.index + m[0].length })
    expectStart = false
  }
  return out
}

/** Everything word watch marks in these blocks (one hit per stretch of text, the list first). */
export function watchBlocks(blocks: readonly string[], options: WatchOptions = {}): WatchHit[] {
  const off = new Set(options.off ?? [])
  const names = options.names
  const listKeys = new Set((options.list ?? []).map(cleanEntry).filter(Boolean))
  // Collected by priority: earlier kinds win where marks would overlap.
  const byKind: WatchHit[][] = []

  if (!off.has('style') && options.prefer?.length) {
    const hits: WatchHit[] = []
    for (const p of options.prefer) {
      for (const avoid of p.not) {
        const re = entryPattern(avoid)
        if (!re) continue
        blocks.forEach((text, block) => {
          for (const m of text.matchAll(re)) hits.push({ block, from: m.index, to: m.index + m[0].length, kind: 'style', word: cleanEntry(avoid) || avoid.toLowerCase(), tip: `House style: “${p.use}”, not “${avoid}”` })
        })
      }
    }
    byKind.push(hits)
  }

  if (!off.has('list') && options.list?.length) {
    const hits: WatchHit[] = []
    const patterns = patternsFor(options.list)
    blocks.forEach((text, block) => {
      for (const { key, re } of patterns) {
        re.lastIndex = 0
        for (const m of text.matchAll(re)) hits.push({ block, from: m.index, to: m.index + m[0].length, kind: 'list', word: key, tip: `On your watch list: “${key}”` })
      }
    })
    byKind.push(hits)
  }

  if (!off.has('opening')) {
    const hits: WatchHit[] = []
    // Runs of sentences that start with the same word, carried across paragraphs.
    let run: (Token & { block: number })[] = []
    const close = () => {
      const needed = run.length && ARTICLES.has(run[0].key) ? 3 : 2
      if (run.length >= needed) {
        const tip = `${run.length} sentences in a row start with “${run[0].word}”`
        for (const t of run) hits.push({ block: t.block, from: t.from, to: t.to, kind: 'opening', word: t.key, tip })
      }
    }
    blocks.forEach((text, block) => {
      for (const t of sentenceStarts(text)) {
        if (run.length && run[0].key === t.key) run.push({ ...t, block })
        else {
          close()
          run = [{ ...t, block }]
        }
      }
    })
    close()
    byKind.push(hits)
  }

  const wantAdverbs = !off.has('adverb')
  const overused = off.has('overused') ? new Map<string, number>() : new Map(overusedWords(blocks, names, listKeys).map((o) => [o.word, o.count]))
  if (wantAdverbs || overused.size) {
    const hits: WatchHit[] = []
    blocks.forEach((text, block) => {
      for (const t of tokens(text)) {
        if (names?.has(t.key) || listKeys.has(t.key)) continue
        if (wantAdverbs && isAdverb(t.key)) hits.push({ block, from: t.from, to: t.to, kind: 'adverb', word: t.key, tip: 'Adverb: is there a stronger verb?' })
        else if (overused.has(t.key)) hits.push({ block, from: t.from, to: t.to, kind: 'overused', word: t.key, tip: `“${t.key}” ${overused.get(t.key)} times in this chapter` })
      }
    })
    byKind.push(hits)
  }

  // Keep the first hit for any stretch of text, in priority order.
  const taken = new Map<number, [number, number][]>()
  const out: WatchHit[] = []
  for (const hits of byKind) {
    for (const h of hits) {
      const spans = taken.get(h.block) ?? []
      if (spans.some(([a, b]) => h.from < b && h.to > a)) continue
      spans.push([h.from, h.to])
      taken.set(h.block, spans)
      out.push(h)
    }
  }
  return out.sort((a, b) => a.block - b.block || a.from - b.from)
}

/** How often each watched word was marked, most first. */
export function tallyHits(hits: readonly WatchHit[]): { kind: WatchKind; word: string; count: number }[] {
  const tally = new Map<string, { kind: WatchKind; word: string; count: number }>()
  for (const h of hits) {
    const id = `${h.kind}:${h.word}`
    const t = tally.get(id)
    if (t) t.count++
    else tally.set(id, { kind: h.kind, word: h.word, count: 1 })
  }
  return [...tally.values()].sort((a, b) => b.count - a.count || a.word.localeCompare(b.word))
}

/** A chapter's paragraphs as plain text. */
export const blocksOf = (doc: JSONContent | undefined): string[] => docToText(doc).split('\n')

/** Every name and alias in the codex, split into lower-case words (never flagged). */
export function codexWords(codex: Project['codex']): Set<string> {
  const out = new Set<string>()
  for (const e of Object.values(codex)) for (const name of [e.name, ...e.aliases]) for (const t of tokens(name)) out.add(t.key)
  return out
}

/** A word or phrase the book uses, with how often. */
export interface BookWord {
  word: string
  count: number
  /** Uses per 1,000 words of the book. */
  per1000: number
}

/** A two-word phrase must come up this often to be listed. */
const PHRASES_MIN = 3

/**
 * The book's most used words and two-word phrases (with at least one word
 * that isn't a function word), for building a watch list. Names are left out.
 */
export function bookWords(project: Project, limit = 40): { words: BookWord[]; phrases: BookWord[]; adverbs: BookWord[]; total: number } {
  const names = codexWords(project.codex)
  const counts = new Map<string, number>()
  const pairs = new Map<string, number>()
  const adverbs = new Map<string, number>()
  let total = 0
  for (const id of project.chapterOrder) {
    for (const text of blocksOf(project.chapters[id]?.content)) {
      let prev: string | null = null
      for (const t of tokens(text)) {
        total++
        if (countable(t.key, names)) counts.set(t.key, (counts.get(t.key) ?? 0) + 1)
        if (isAdverb(t.key) && !names.has(t.key)) adverbs.set(t.key, (adverbs.get(t.key) ?? 0) + 1)
        if (prev && !names.has(prev) && !names.has(t.key) && (!STOP.has(prev) || !STOP.has(t.key))) {
          const pair = `${prev} ${t.key}`
          pairs.set(pair, (pairs.get(pair) ?? 0) + 1)
        }
        prev = t.key
      }
    }
  }
  const top = (m: Map<string, number>, n: number, min = 1) =>
    [...m]
      .filter(([, c]) => c >= min)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, n)
      .map(([word, count]) => ({ word, count, per1000: total ? Math.round((count * 10000) / total) / 10 : 0 }))
  return { words: top(counts, limit), phrases: top(pairs, Math.ceil(limit / 2), PHRASES_MIN), adverbs: top(adverbs, Math.ceil(limit / 2)), total }
}
