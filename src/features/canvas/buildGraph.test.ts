import { describe, expect, it } from 'vitest'
import type { Chapter, CodexEntry, Project, Relationship } from '@/domain/types'
import { buildGraph, facingSides } from './buildGraph'

const chapter = (id: string): Chapter => ({ id, title: id, synopsis: '', status: 'draft', content: { type: 'doc' }, wordCount: 0 })
const entry = (id: string): CodexEntry => ({ id, kind: 'character', name: id, aliases: [], summary: '', fields: {} })

/** Two chapters side by side; Mira under chapter 1, Voss under chapter 2. */
const project = (relationships: Relationship[]): Project => ({
  formatVersion: 2,
  id: 'p',
  title: 't',
  author: '',
  chapterOrder: ['c1', 'c2'],
  chapters: { c1: chapter('c1'), c2: chapter('c2') },
  codex: { mira: entry('mira'), voss: entry('voss') },
  relationships,
  canvas: { positions: { c1: { x: 0, y: 0 }, c2: { x: 400, y: 0 }, mira: { x: 0, y: 300 }, voss: { x: 400, y: 300 } } },
})
const edge = (p: Project, id: string) => buildGraph(p).edges.find((e) => e.id === id)!

describe('facingSides', () => {
  const at = (x: number, y: number) => ({ x, y, w: 100, h: 50 })
  it('joins the sides that face each other', () => {
    expect(facingSides(at(0, 0), at(300, 10))).toEqual({ fromSide: 'right', toSide: 'left' })
    expect(facingSides(at(300, 0), at(0, 10))).toEqual({ fromSide: 'left', toSide: 'right' })
    expect(facingSides(at(0, 0), at(10, 300))).toEqual({ fromSide: 'bottom', toSide: 'top' })
    expect(facingSides(at(0, 300), at(10, 0))).toEqual({ fromSide: 'top', toSide: 'bottom' })
  })
})

describe('link lines', () => {
  it('keep the points the writer drew between', () => {
    const e = edge(project([{ id: 'r', from: 'mira', to: 'voss', label: '', fromSide: 'top', toSide: 'bottom' }]), 'r')
    expect([e.sourceHandle, e.targetHandle]).toEqual(['top', 'bottom'])
  })

  it('know whether the writer chose those points, or they may go another way round', () => {
    const at = (more: Partial<Relationship>) => edge(project([{ id: 'r', from: 'mira', to: 'voss', label: '', ...more }]), 'r').data
    expect(at({})).toMatchObject({ free: true })
    expect(at({ fromSide: 'top' })).not.toHaveProperty('free')
  })

  it('otherwise use the facing sides, for any two cards', () => {
    expect(edge(project([{ id: 'r', from: 'mira', to: 'voss', label: '' }]), 'r')).toMatchObject({ sourceHandle: 'right', targetHandle: 'left' })
    // An entry under a chapter links up to it.
    expect(edge(project([{ id: 'r', from: 'voss', to: 'c2', label: '' }]), 'r')).toMatchObject({ sourceHandle: 'top', targetHandle: 'bottom' })
  })

  it('never attach to the left of the first chapter (it has no point there)', () => {
    const e = edge(project([{ id: 'r', from: 'c2', to: 'c1', label: '' }]), 'r')
    expect(e.sourceHandle).toBe('left')
    expect(e.targetHandle).not.toBe('left')
  })
})

describe('where chapters start', () => {
  const ids = Array.from({ length: 10 }, (_, i) => `c${i + 1}`)
  const long: Project = { ...project([]), chapterOrder: ids, chapters: Object.fromEntries(ids.map((id) => [id, chapter(id)])), canvas: { positions: {} } }
  const { nodes, edges } = buildGraph(long)
  const at = (id: string) => nodes.find((n) => n.id === id)!.position

  it('in rows, the last one always just over the codex', () => {
    expect(at('c1')).toEqual({ x: 0, y: -230 })
    expect(at('c8')).toEqual({ x: 7 * 260, y: -230 })
    expect(at('c9')).toEqual({ x: 0, y: 0 })
  })

  it('with the story line running between the rows', () => {
    const line = (id: string) => edges.find((e) => e.id === id)!
    expect([line('seq_c8_c9').sourceHandle, line('seq_c8_c9').targetHandle]).toEqual(['bottom', 'top'])
    expect([line('seq_c1_c2').sourceHandle, line('seq_c1_c2').targetHandle]).toEqual(['right', 'left'])
  })
})

describe('damaged projects', () => {
  it('skips links to a chapter that has no place in the order, instead of crashing', () => {
    const p = project([{ id: 'r', from: 'mira', to: 'lost', label: '' }])
    const damaged = { ...p, chapters: { ...p.chapters, lost: chapter('lost') } }
    expect(() => buildGraph(damaged)).not.toThrow()
    expect(buildGraph(damaged).edges.some((e) => e.id === 'r')).toBe(false)
  })
})

describe('the book’s own kinds', () => {
  const ship = { id: 'kind_ship' as const, label: 'Ship', color: 'blue' as const, shape: 'hexagon' as const, fields: [] }
  const p: Project = {
    ...project([]),
    canvas: { positions: {} },
    kinds: [ship],
    codex: { mira: entry('mira'), wren: { ...entry('wren'), kind: 'kind_ship' }, odd: { ...entry('odd'), kind: 'kind_gone' } },
  }
  const at = (id: string) => buildGraph(p).nodes.find((n) => n.id === id)!

  it('start in a row of their own, under the built-in kinds; a kind the book no longer has goes last', () => {
    expect(at('mira').position.y).toBe(240)
    expect(at('wren').position.y).toBe(240 + 5 * 150)
    expect(at('odd').position.y).toBe(240 + 5 * 150)
  })

  it('name their cards by the kind’s name', () => {
    expect(at('wren').ariaLabel).toBe('Ship: wren, not in a chapter yet')
    expect(at('odd').ariaLabel).toBe('Other: odd, not in a chapter yet')
  })
})

describe('link kinds', () => {
  it('names the kind for screen readers, draws its line and tags it for the filter', () => {
    const e = edge(project([{ id: 'r', from: 'mira', to: 'voss', label: 'old wound', kind: 'rival' }]), 'r')
    expect(e.ariaLabel).toBe('Link from mira to voss (rival): old wound')
    expect(e.data).toEqual({ linkKind: 'rival', free: true })
    expect(e.style).toMatchObject({ '--link-color': 'var(--kind-faction)' })
  })
  it('a plain link stays plain', () => {
    const e = edge(project([{ id: 'r', from: 'mira', to: 'voss', label: '' }]), 'r')
    expect(e.ariaLabel).toBe('Link from mira to voss')
    expect(e.data).toEqual({ linkKind: 'link', free: true })
  })
})
