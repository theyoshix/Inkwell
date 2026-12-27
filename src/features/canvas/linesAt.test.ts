import type { Edge } from '@xyflow/react'
import { describe, expect, it } from 'vitest'
import { nearestFirst } from './linesAt'
import { litEdges } from './litEdges'

describe('nearestFirst', () => {
  const across = { id: 'across', points: [{ x: 0, y: 0 }, { x: 50, y: 0 }, { x: 100, y: 0 }] }
  const along = { id: 'along', points: [{ x: 0, y: 6 }, { x: 100, y: 6 }] }
  it('puts the line passing closest first, even between its points', () => {
    expect(nearestFirst([along, across], { x: 27, y: 1 })).toEqual(['across', 'along'])
    expect(nearestFirst([across, along], { x: 27, y: 5 })).toEqual(['along', 'across'])
  })
  it('measures to the end of a line, not past it', () => {
    const short = { id: 'short', points: [{ x: 0, y: 1 }, { x: 10, y: 1 }] }
    expect(nearestFirst([short, along], { x: 60, y: 1 })).toEqual(['along', 'short'])
  })
  it('copes with a line that has no length', () => {
    expect(nearestFirst([{ id: 'dot', points: [{ x: 1, y: 1 }, { x: 1, y: 1 }] }, { id: 'none', points: [] }], { x: 0, y: 0 })).toEqual(['dot', 'none'])
  })
})

describe('litEdges', () => {
  const edges = [
    { id: 'r1', type: 'link', source: 'a', target: 'b', className: 'edge-relationship is-dim' },
    { id: 'r2', type: 'link', source: 'a', target: 'c', className: 'edge-relationship is-dim' },
    { id: 'seq', source: 'a', target: 'b' },
  ] as Edge[]
  it('lights a pair’s lines whichever way round, and leaves the rest', () => {
    const [lit, other, seq] = litEdges(edges, ['b', 'a'])
    expect(lit.className).toBe('edge-relationship is-lit')
    expect(other).toBe(edges[1])
    expect(seq).toBe(edges[2])
    expect(litEdges(edges, null)).toBe(edges)
  })
})
