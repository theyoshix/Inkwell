import { describe, expect, it } from 'vitest'
import type { Chapter, CodexEntry, Project } from '@/domain/types'
import { buildGraph } from './buildGraph'
import { cardKeysHint, cardLabel } from './cardLabels'
import { findAppearances } from './storyMap'

const chapter = (id: string, title: string, wordCount: number): Chapter => ({
  id,
  title,
  synopsis: '',
  status: 'draft',
  content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Mira walked.' }] }] },
  wordCount,
})
const entry = (id: string, name: string): CodexEntry => ({ id, kind: 'character', name, aliases: [], summary: '', fields: {} })

const project: Project = {
  formatVersion: 2,
  id: 'p',
  title: 't',
  author: '',
  chapterOrder: ['c1', 'c2'],
  chapters: { c1: chapter('c1', 'The Lantern Road', 1240), c2: chapter('c2', '  ', 1) },
  codex: { mira: entry('mira', 'Mira'), voss: entry('voss', 'Voss') },
  relationships: [{ id: 'r1', from: 'mira', to: 'voss', label: 'rivals' }],
  notes: { n1: { id: 'n1', text: 'Check the bridge scene:\nthe tide was out the day before, so the crossing should be dry.' }, n2: { id: 'n2', text: '' } },
  regions: { g1: { id: 'g1', label: 'Act one', color: 'plain', size: { w: 400, h: 300 } } },
  canvas: { positions: {} },
}
const graph = buildGraph(project, { appearances: findAppearances(project) })
const label = (id: string) => graph.nodes.find((n) => n.id === id)!.ariaLabel

describe('card names', () => {
  it('names each card by what it is, not its run-together text', () => {
    expect(label('c1')).toBe(`Chapter 1: The Lantern Road, draft, ${(1240).toLocaleString()} words, 1 from the codex appears`)
    expect(label('c2')).toBe('Chapter 2: Untitled, draft, 1 word, 1 from the codex appears')
    expect(label('mira')).toBe('Character: Mira, in 2 chapters')
    expect(label('voss')).toBe('Character: Voss, not in a chapter yet')
    expect(label('n1')).toBe('Note: Check the bridge scene: the tide was out the day before, so…')
    expect(label('n2')).toBe('Note: empty')
    expect(label('g1')).toBe('Region: Act one')
  })

  it('names links by the cards they join', () => {
    expect(graph.edges.find((e) => e.id === 'r1')?.ariaLabel).toBe('Link from Mira to Voss: rivals')
  })

  it('works on a node directly, too', () => {
    expect(cardLabel(graph.nodes.find((n) => n.id === 'mira')!)).toBe('Character: Mira, in 2 chapters')
  })

  it('tells the rename key as bound, and leaves it out when unbound', () => {
    expect(cardKeysHint('F2')).toContain('F2 renames it.')
    expect(cardKeysHint(undefined)).not.toContain('renames')
    expect(cardKeysHint('F2')).not.toMatch(/delete/i)
  })
})

describe('a region with a map', () => {
  it('says so', () => {
    const node = { id: 'g', type: 'region', position: { x: 0, y: 0 }, data: { region: { id: 'g', label: 'North', color: 'plain', size: { w: 1, h: 1 }, map: 'img_1' } } } as const
    expect(cardLabel(node as never)).toBe('Region: North, with a map')
  })
})
