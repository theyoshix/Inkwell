import { describe, expect, it } from 'vitest'
import {
  addResearch,
  attachResearch,
  attachmentsOf,
  cleanUrl,
  detachResearch,
  linkSite,
  newResearchItem,
  removeResearch,
  researchFor,
  researchLabel,
  shelfItems,
  updateResearch,
} from './research'
import type { Project } from './types'

const base: Project = {
  formatVersion: 2,
  id: 'p',
  title: 'T',
  author: '',
  chapterOrder: ['c1'],
  chapters: { c1: { id: 'c1', title: 'The Wake', synopsis: '', status: 'draft', wordCount: 0, content: { type: 'doc' } } },
  codex: { mira: { id: 'mira', kind: 'character', name: 'Mira', aliases: [], summary: '', fields: {} } },
  relationships: [],
  canvas: { positions: {} },
}

describe('the research shelf', () => {
  it('makes an item with trimmed words, no empty source, and each attachment once', () => {
    const item = newResearchItem({ kind: 'quote', text: '  The sea is everything. ', source: '  ', attachedTo: ['mira', 'mira'] }, new Date('2026-01-02T03:04:05Z'))
    expect(item).toMatchObject({ kind: 'quote', text: 'The sea is everything.', attachedTo: ['mira'], added: '2026-01-02T03:04:05.000Z' })
    expect(item).not.toHaveProperty('source')
    expect(item.id).toMatch(/^rs_/)
  })

  it('adds, edits and removes, newest last', () => {
    const a = { ...newResearchItem({ kind: 'quote', text: 'one' }), id: 'a' }
    const b = { ...newResearchItem({ kind: 'link', url: 'https://example.com/', text: '' }), id: 'b' }
    let p = addResearch(addResearch(base, a), b)
    expect(p.research?.map((r) => r.id)).toEqual(['a', 'b'])
    p = updateResearch(p, 'a', { text: ' two ', source: ' Moby-Dick, p. 12 ' })
    expect(p.research?.[0]).toMatchObject({ text: 'two', source: 'Moby-Dick, p. 12' })
    p = updateResearch(p, 'a', { source: '' })
    expect(p.research?.[0]).not.toHaveProperty('source')
    p = removeResearch(p, 'b')
    expect(p.research?.map((r) => r.id)).toEqual(['a'])
    expect(removeResearch(p, 'a').research).toBeUndefined()
  })

  it('attaches once, detaches, and finds what an entry or chapter has, newest first', () => {
    const a = { ...newResearchItem({ kind: 'quote', text: 'a' }), id: 'a' }
    const b = { ...newResearchItem({ kind: 'quote', text: 'b' }), id: 'b' }
    let p = addResearch(addResearch(base, a), b)
    p = attachResearch(attachResearch(p, 'a', 'mira'), 'a', 'mira')
    p = attachResearch(p, 'b', 'mira')
    p = attachResearch(p, 'b', 'c1')
    expect(p.research?.[0].attachedTo).toEqual(['mira'])
    expect(researchFor(p, 'mira').map((r) => r.id)).toEqual(['b', 'a'])
    p = detachResearch(p, 'b', 'mira')
    expect(researchFor(p, 'mira').map((r) => r.id)).toEqual(['a'])
    expect(researchFor(p, 'c1').map((r) => r.id)).toEqual(['b'])
  })

  it('skips attachments to things since deleted, without forgetting them', () => {
    const item = { ...newResearchItem({ kind: 'quote', text: 'a', attachedTo: ['mira', 'gone'] }), id: 'a' }
    expect(attachmentsOf(base, item)).toEqual(['mira'])
    expect(item.attachedTo).toEqual(['mira', 'gone'])
  })

  it('shows all, one thing’s, or the loose items, and looks in text, source and address', () => {
    const quote = { ...newResearchItem({ kind: 'quote', text: 'Salt and tar', source: 'Old sailor', attachedTo: ['mira'] }), id: 'q' }
    const link = { ...newResearchItem({ kind: 'link', url: 'https://en.wikipedia.org/wiki/Lighthouse', text: '' }), id: 'l' }
    // Attached only to something deleted: counts as loose.
    const orphan = { ...newResearchItem({ kind: 'quote', text: 'Lost', attachedTo: ['gone'] }), id: 'o' }
    const p = { ...base, research: [quote, link, orphan] }
    expect(shelfItems(p, { type: 'all' }).map((r) => r.id)).toEqual(['o', 'l', 'q'])
    expect(shelfItems(p, { type: 'for', id: 'mira' }).map((r) => r.id)).toEqual(['q'])
    expect(shelfItems(p, { type: 'loose' }).map((r) => r.id)).toEqual(['o', 'l'])
    expect(shelfItems(p, { type: 'all' }, 'SAILOR').map((r) => r.id)).toEqual(['q'])
    expect(shelfItems(p, { type: 'all' }, 'lighthouse').map((r) => r.id)).toEqual(['l'])
    expect(shelfItems(p, { type: 'for', id: 'mira' }, 'lighthouse')).toEqual([])
  })
})

describe('links', () => {
  it('makes a typed address whole', () => {
    expect(cleanUrl('example.com/page')).toBe('https://example.com/page')
    expect(cleanUrl(' https://en.wikipedia.org/wiki/Tide ')).toBe('https://en.wikipedia.org/wiki/Tide')
    expect(cleanUrl('http://localhost:3000/x')).toBe('http://localhost:3000/x')
  })
  it('refuses what isn’t a web address', () => {
    for (const bad of ['', 'notes', 'two words.com', 'javascript:alert(1)', 'file:///C:/secret.txt', 'mailto:a@b.com', 'ftp://example.com']) {
      expect(cleanUrl(bad), bad).toBeNull()
    }
  })
  it('names a link by its site, without www', () => {
    expect(linkSite('https://www.example.com/a/b')).toBe('example.com')
    expect(linkSite('not a url')).toBe('not a url')
  })
  it('reads in one short line', () => {
    const quote = newResearchItem({ kind: 'quote', text: 'A very\nlong   quote that goes on' })
    expect(researchLabel(quote, 12)).toBe('A very long…')
    expect(researchLabel(newResearchItem({ kind: 'link', url: 'https://www.example.com/', text: '' }))).toBe('example.com')
    expect(researchLabel(newResearchItem({ kind: 'image', image: 'img' }))).toBe('Image')
  })
})
