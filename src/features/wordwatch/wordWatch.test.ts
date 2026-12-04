import { describe, expect, it } from 'vitest'
import type { Chapter, CodexEntry, Project } from '@/domain/types'
import { textToDoc } from '@/lib/text/words'
import { parseWatchSuggestions, watchMessages } from './suggestWatch'
import { addWatchWords, removeWatchWord } from './watchList'
import { bookWords, cleanEntry, codexWords, isAdverb, overusedWords, tallyHits, watchBlocks } from './wordWatch'

const words = (hits: ReturnType<typeof watchBlocks>, blocks: string[]) => hits.map((h) => `${h.kind}:${blocks[h.block].slice(h.from, h.to)}`)

const chapter = (id: string, text: string): Chapter => ({ id, title: `Ch ${id}`, synopsis: '', status: 'draft', wordCount: 1, content: textToDoc(text) })
const entry = (name: string, aliases: string[] = []): CodexEntry => ({ id: `e_${name}`, kind: 'character', name, aliases, summary: '', tags: [], fields: {} }) as unknown as CodexEntry
const project = (chapters: Chapter[], extra: Partial<Project> = {}): Project => ({
  formatVersion: 2, id: 'p', title: 'The Ember Lantern', author: '',
  chapterOrder: chapters.map((c) => c.id),
  chapters: Object.fromEntries(chapters.map((c) => [c.id, c])),
  codex: {}, relationships: [], canvas: { positions: {} }, ...extra,
})

describe('word watch', () => {
  it('marks list entries as whole words and phrases, any case, either apostrophe', () => {
    const blocks = ['Just then she began  to run, justly. It’s fine; it\'s FINE.']
    const hits = watchBlocks(blocks, { list: ['just', 'Began to', "it's fine"], off: ['adverb', 'opening', 'overused'] })
    expect(words(hits, blocks)).toEqual(['list:Just', 'list:began  to', 'list:It’s fine', "list:it's FINE"])
    expect(hits[0].tip).toContain('“just”')
  })

  it('finds -ly adverbs but not -ly adjectives, nouns or names', () => {
    expect(isAdverb('quickly')).toBe(true)
    expect(['lovely', 'family', 'only', 'holy', 'fly'].some(isAdverb)).toBe(false)
    const blocks = ['She smiled sadly at the lovely Kelly and the family.', 'Ashly ran.']
    const hits = watchBlocks(blocks, { off: ['list', 'opening', 'overused'], names: new Set(['ashly']) })
    expect(words(hits, blocks)).toEqual(['adverb:sadly'])
  })

  it('marks sentences in a row that start the same way (three for "the", "a" and "an")', () => {
    const blocks = ['She ran. She hid! He waited.', 'The door shut. The lamp went out.', '“Is it over?” He laughed. The night fell.']
    const hits = watchBlocks(blocks, { off: ['list', 'adverb', 'overused'] })
    expect(words(hits, blocks)).toEqual(['opening:She', 'opening:She'])
    expect(hits[0].tip).toBe('2 sentences in a row start with “She”')
    // Runs carry across paragraphs: a third "The" makes it count.
    const more = ['The door shut. The lamp went out.', 'The night fell.']
    expect(watchBlocks(more, { off: ['list', 'adverb', 'overused'] })).toHaveLength(3)
  })

  it('marks content words a chapter uses a lot, never function words or names', () => {
    const text = Array.from({ length: 6 }, () => 'Mira glanced at the door and the window.').join(' ')
    const names = new Set(['mira'])
    expect(overusedWords([text], names)).toEqual([
      { word: 'door', count: 6 },
      { word: 'glanced', count: 6 },
      { word: 'window', count: 6 },
    ])
    const hits = watchBlocks([text], { off: ['list', 'adverb', 'opening'], names })
    expect(hits).toHaveLength(18)
    expect(hits[0].tip).toBe('“glanced” 6 times in this chapter')
    expect(tallyHits(hits)[0]).toEqual({ kind: 'overused', word: 'door', count: 6 })
  })

  it('marks each stretch once, the list first, and nothing when every kind is off', () => {
    const blocks = ['Slowly it rose. Slowly it fell.']
    const hits = watchBlocks(blocks, { list: ['slowly'] })
    expect(words(hits, blocks)).toEqual(['list:Slowly', 'list:Slowly'])
    expect(watchBlocks(blocks, { list: ['slowly'], off: ['list', 'adverb', 'overused', 'opening'] })).toEqual([])
  })

  it('marks spellings the house style avoids, ahead of the watch list', () => {
    const blocks = ['The gray cat, GRAY as ash, was okay. Grayson waited.']
    const prefer = [{ use: 'grey', not: ['gray'] }, { use: 'OK', not: ['okay'] }]
    const hits = watchBlocks(blocks, { list: ['gray'], prefer, off: ['adverb', 'opening', 'overused'] })
    expect(words(hits, blocks)).toEqual(['style:gray', 'style:GRAY', 'style:okay'])
    expect(hits[0].tip).toBe('House style: “grey”, not “gray”')
    const listOnly = watchBlocks(blocks, { list: ['gray'], prefer, off: ['style', 'adverb', 'opening', 'overused'] })
    expect(words(listOnly, blocks)).toEqual(['list:gray', 'list:GRAY'])
  })
})

describe('the watch list', () => {
  it('tidies entries and skips blanks and repeats', () => {
    expect(cleanEntry('  Began   To. ')).toBe('began to')
    expect(cleanEntry(' … ')).toBe('')
    const p = addWatchWords(project([]), ['Just', ' just ', '', 'Began to'])
    expect(p.watchWords).toEqual(['just', 'began to'])
    expect(addWatchWords(p, ['JUST'])).toBe(p)
    expect(removeWatchWord(removeWatchWord(p, 'just'), 'began to').watchWords).toBeUndefined()
  })

  it("counts the book's words, phrases and adverbs, leaving out names", () => {
    const p = project([chapter('a', 'Mira just smiled. Mira just nodded quietly.\n\nShe just turned to go.')], { codex: { e: entry('Mira') } })
    expect(codexWords(p.codex).has('mira')).toBe(true)
    const book = bookWords(p)
    expect(book.total).toBe(12)
    expect(book.words[0]).toEqual({ word: 'just', count: 3, per1000: 250 })
    expect(book.words.some((w) => w.word === 'mira')).toBe(false)
    expect(book.adverbs).toEqual([{ word: 'quietly', count: 1, per1000: 83.3 }])
  })
})

describe('watch suggestions', () => {
  it('send counts and the list so far, never the prose', () => {
    const p = project([chapter('a', 'SECRET just smiled. Just so. She just went.')], { watchWords: ['very'] })
    const text = watchMessages(p).map((m) => m.content).join('\n')
    expect(text).toContain('The Ember Lantern')
    expect(text).toContain('just — 3')
    expect(text).toContain('Already on their list: very')
    expect(text).not.toContain('SECRET just smiled')
  })

  it('read the reply, tidying entries and skipping listed, repeated and long ones', () => {
    const reply = '[{"word":"Just","why":"Filler."},{"word":"very"},{"word":"just"},{"word":"a b c d e"},{"word":3},{"word":"began to","why":" Delays the action. "}]'
    expect(parseWatchSuggestions(reply, { watchWords: ['very'] })).toEqual([
      { word: 'just', why: 'Filler.' },
      { word: 'began to', why: 'Delays the action.' },
    ])
    expect(() => parseWatchSuggestions('sorry', {})).toThrow()
  })
})
