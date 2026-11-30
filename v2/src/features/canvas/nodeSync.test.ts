import { describe, expect, it } from 'vitest'
import type { CodexEntry, Project } from '@/domain/types'
import { buildGraph, type CanvasNode } from './buildGraph'
import { carryOver } from './nodeSync'

const entry = (id: string, name: string): CodexEntry => ({ id, kind: 'character', name, aliases: [], summary: '', fields: {} })
const project = (codex: Record<string, CodexEntry>): Project => ({
  formatVersion: 2, id: 'p', title: 'T', author: '', chapterOrder: [], chapters: {}, codex, relationships: [], canvas: { positions: {} },
})
const measured = (nodes: CanvasNode[]) => nodes.map((n) => ({ ...n, measured: { width: 180, height: 50 }, selected: n.id === 'a' }))

describe('carryOver', () => {
  it("keeps each card's size and selection, so nothing is measured (hidden) again", () => {
    const codex = { a: entry('a', 'Mira'), b: entry('b', 'Voss') }
    const current = measured(buildGraph(project(codex)).nodes)
    const { nodes } = carryOver(current, buildGraph(project(codex)).nodes)
    expect(nodes.every((n) => n.measured?.width === 180)).toBe(true)
    expect(nodes.find((n) => n.id === 'a')?.selected).toBe(true)
  })

  it('lists only the cards whose content changed', () => {
    const codex = { a: entry('a', 'Mira'), b: entry('b', 'Voss') }
    const current = measured(buildGraph(project(codex)).nodes)
    const { changed } = carryOver(current, buildGraph(project({ ...codex, b: entry('b', 'Captain Voss') })).nodes)
    expect(changed).toEqual(['b'])
  })

  it('leaves new cards for React Flow to measure', () => {
    const mira = entry('a', 'Mira')
    const current = measured(buildGraph(project({ a: mira })).nodes)
    const { nodes, changed } = carryOver(current, buildGraph(project({ a: mira, c: entry('c', 'Wren') })).nodes)
    expect(nodes.find((n) => n.id === 'c')?.measured).toBeUndefined()
    expect(changed).toEqual([])
  })
})
