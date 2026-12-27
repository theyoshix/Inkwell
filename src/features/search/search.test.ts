import { describe, expect, it } from 'vitest'
import type { Project } from '@/domain/types'
import { chapterDoc, replaceInDoc, searchProject, snippet } from './searchProject'

const p = (...parts: object[]) => ({ type: 'paragraph', content: parts })
const t = (text: string, ...marks: string[]) => ({ type: 'text', text, ...(marks.length && { marks: marks.map((type) => ({ type })) }) })

const project: Project = {
  formatVersion: 2,
  id: 'p',
  title: 'T',
  author: '',
  chapterOrder: ['c2', 'c1'],
  chapters: {
    c1: { id: 'c1', title: 'One', synopsis: '', status: 'draft', wordCount: 0, content: { type: 'doc', content: [p(t('Edda lit the lantern.')), p(t('Lanterns everywhere.'))] } },
    c2: { id: 'c2', title: 'Two', synopsis: '', status: 'draft', wordCount: 0, content: { type: 'doc', content: [p(t('A '), t('lantern', 'italic'), t(' swung.'))] } },
  },
  codex: {
    e1: { id: 'e1', kind: 'item', name: 'Storm lantern', aliases: [], summary: 'Never goes out.', fields: { Origin: 'A lantern from the north.' } },
    e2: { id: 'e2', kind: 'character', name: 'Edda', aliases: [], summary: '', fields: {} },
  },
  relationships: [],
  canvas: { positions: {} },
}

describe('searchProject', () => {
  it('finds matches in binder order with per-chapter match numbers', () => {
    const r = searchProject(project, { query: 'lantern', caseSensitive: false, wholeWord: false })
    expect(r.chapters.map((c) => c.chapterId)).toEqual(['c2', 'c1'])
    expect(r.chapters[1].hits.map((h) => h.index)).toEqual([0, 1])
    expect(r.chapterMatches).toBe(3)
    expect(r.chapters[1].hits[0]).toMatchObject({ before: 'Edda lit the ', match: 'lantern', after: '.' })
  })

  it('respects whole-word and case options', () => {
    expect(searchProject(project, { query: 'lantern', caseSensitive: false, wholeWord: true }).chapterMatches).toBe(2)
    expect(searchProject(project, { query: 'Lantern', caseSensitive: true, wholeWord: false }).chapterMatches).toBe(1)
  })

  it('finds the note on two linked cards once, under one of them', () => {
    const noted = { ...project, relationships: [{ id: 'r', from: 'e2', to: 'e1', label: '', note: 'She stole it from the drowned.' }] }
    const r = searchProject(noted, { query: 'drowned', caseSensitive: false, wholeWord: false })
    expect(r.codex.map((c) => [c.entryId, c.hits.map((h) => h.field)])).toEqual([['e2', ['With Storm lantern']]])
  })

  it('searches codex names, summaries and fields', () => {
    const r = searchProject(project, { query: 'lantern', caseSensitive: false, wholeWord: false })
    expect(r.codex).toHaveLength(1)
    expect(r.codex[0].hits.map((h) => h.field)).toEqual(['Name', 'Origin'])
  })

  it('returns nothing for an empty query', () => {
    expect(searchProject(project, { query: '', caseSensitive: false, wholeWord: false }).chapters).toEqual([])
  })
})

describe('snippet', () => {
  it('trims long context to whole words with ellipses', () => {
    const text = 'one two three four five six seven eight nine ten eleven twelve MATCH thirteen fourteen fifteen sixteen seventeen eighteen nineteen'
    const start = text.indexOf('MATCH')
    const s = snippet(text, start, start + 5)
    expect(s.before.startsWith('…')).toBe(true)
    expect(s.before.endsWith('twelve ')).toBe(true)
    expect(s.before.slice(1, 2)).not.toBe(' ') // starts on a word, not mid-word
    expect(s.after.endsWith('…')).toBe(true)
    expect(s.match).toBe('MATCH')
  })
})

describe('replaceInDoc', () => {
  it('replaces every match, keeps formatting and recounts words', () => {
    const doc = chapterDoc(project.chapters.c2.content)!
    const r = replaceInDoc(doc, { query: 'lantern', caseSensitive: false, wholeWord: true }, 'storm lamp')!
    expect(r.replaced).toBe(1)
    expect(r.wordCount).toBe(4)
    const runs = r.content.content![0].content!
    expect(runs[1]).toMatchObject({ text: 'storm lamp', marks: [{ type: 'italic' }] })
  })

  it('returns null when nothing matches', () => {
    const doc = chapterDoc(project.chapters.c2.content)!
    expect(replaceInDoc(doc, { query: 'zebra', caseSensitive: false, wholeWord: false }, 'x')).toBeNull()
  })
})
