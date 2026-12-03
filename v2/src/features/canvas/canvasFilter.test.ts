import { describe, expect, it } from 'vitest'
import type { Chapter, CodexEntry, CodexKind, Project } from '@/domain/types'
import { buildGraph } from './buildGraph'
import { cardTypes, filterGraph, findCards } from './canvasFilter'

const chapter = (id: string, title: string, synopsis = ''): Chapter => ({
  id, title, synopsis, status: 'draft', content: { type: 'doc', content: [] }, wordCount: 0,
})
const entry = (id: string, kind: CodexKind, name: string, summary = '', aliases: string[] = []): CodexEntry => ({ id, kind, name, aliases, summary, fields: {} })

const project: Project = {
  formatVersion: 2,
  id: 'p',
  title: 'Test',
  author: '',
  chapterOrder: ['c1', 'c2'],
  chapters: { c1: chapter('c1', 'The Lantern Road', 'Mira leaves home.'), c2: chapter('c2', 'Ashfall') },
  codex: {
    mira: entry('mira', 'character', 'Mira', 'Carries the lantern.'),
    voss: entry('voss', 'character', 'Captain Voss', '', ['the captain']),
    lantern: entry('lantern', 'item', 'Ember Lantern'),
    town: entry('town', 'location', 'Hollowmere'),
  },
  relationships: [{ id: 'r1', from: 'mira', to: 'town', label: '' }, { id: 'r2', from: 'mira', to: 'voss', label: '' }],
  canvas: { positions: {} },
}

describe('findCards', () => {
  it('finds by name, alias, title, synopsis and summary, names first', () => {
    expect(findCards(project, 'lantern')).toEqual(['c1', 'lantern', 'mira'])
    expect(findCards(project, 'captain')).toEqual(['voss'])
    expect(findCards(project, 'MIRA')).toEqual(['mira', 'c1'])
  })

  it('needs every word, in any order', () => {
    expect(findCards(project, 'road lantern')).toEqual(['c1'])
    expect(findCards(project, 'road ashfall')).toEqual([])
    expect(findCards(project, '   ')).toEqual([])
  })

  it('looks only among the cards given', () => {
    expect(findCards(project, 'lantern', new Set(['mira', 'lantern']))).toEqual(['lantern', 'mira'])
  })
})

describe('filterGraph', () => {
  it('drops hidden kinds and the lines to them', () => {
    const graph = buildGraph(project)
    const { nodes, edges } = filterGraph(graph, new Set(['location', 'chapter']))
    expect(nodes.map((n) => n.id).sort()).toEqual(['lantern', 'mira', 'voss'])
    expect(edges.map((e) => e.id)).toEqual(['r2'])
  })

  it('leaves the graph alone when nothing is hidden', () => {
    const graph = buildGraph(project)
    expect(filterGraph(graph, new Set())).toBe(graph)
  })
})

describe('notes', () => {
  const withNotes: Project = {
    ...project,
    notes: { n1: { id: 'n1', text: 'Is the lantern alive?\nAsk Mira.' } },
    relationships: [...project.relationships, { id: 'r3', from: 'n1', to: 'lantern', label: '' }],
  }

  it('are found by their words, after chapters and entries', () => {
    expect(findCards(withNotes, 'lantern alive')).toEqual(['n1'])
    expect(findCards(withNotes, 'lantern')).toEqual(['c1', 'lantern', 'mira', 'n1'])
  })

  it('are drawn, linked, and hidden by the filter like any card', () => {
    const graph = buildGraph(withNotes)
    expect(graph.nodes.find((n) => n.id === 'n1')?.type).toBe('note')
    expect(graph.edges.some((e) => e.id === 'r3')).toBe(true)
    const filtered = filterGraph(graph, new Set(['note']))
    expect(filtered.nodes.some((n) => n.id === 'n1')).toBe(false)
    expect(filtered.edges.some((e) => e.id === 'r3')).toBe(false)
  })
})

describe('cardTypes', () => {
  it('lists chapters, every kind the book has, then notes', () => {
    expect(cardTypes({})).toEqual(['chapter', 'character', 'location', 'item', 'faction', 'lore', 'note'])
    expect(cardTypes({ kinds: [{ id: 'kind_ship', label: 'Ship', color: 'blue', shape: 'hexagon', fields: [] }] }).at(-2)).toBe('kind_ship')
  })
})

describe('filterGraph and link kinds', () => {
  it('drops links of hidden kinds and keeps the cards', () => {
    const kinded: Project = { ...project, relationships: [{ ...project.relationships[0], kind: 'family' }, project.relationships[1]] }
    const graph = buildGraph(kinded)
    const family = filterGraph(graph, new Set(), new Set(['family']))
    expect(family.nodes).toEqual(graph.nodes)
    expect(family.edges.map((e) => e.id)).not.toContain('r1')
    expect(family.edges.map((e) => e.id)).toContain('r2')
    expect(filterGraph(graph, new Set(), new Set(['link'])).edges.map((e) => e.id)).not.toContain('r2')
  })
})
