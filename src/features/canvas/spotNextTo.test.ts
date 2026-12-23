import { describe, expect, it } from 'vitest'
import type { CodexEntry, Project } from '@/domain/types'
import { spotNextTo } from './spotNextTo'

const entry = (id: string): CodexEntry => ({ id, kind: 'character', name: id, aliases: [], summary: '', fields: {} })
const project = (positions: Record<string, { x: number; y: number }>): Project => ({
  formatVersion: 2, id: 'p', title: 'T', author: '', chapterOrder: [], chapters: {},
  codex: Object.fromEntries(Object.keys(positions).map((id) => [id, entry(id)])),
  relationships: [], canvas: { positions },
})
const overlaps = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.abs(a.x - b.x) < 200 && Math.abs(a.y - b.y) < 46

describe('spotNextTo', () => {
  it('goes to the right of a card on its own', () => {
    expect(spotNextTo(project({ mira: { x: 100, y: 50 } }), 'mira')).toEqual({ x: 350, y: 50 })
  })

  it('finds the next free place when that is taken', () => {
    const taken = { mira: { x: 100, y: 50 }, voss: { x: 350, y: 50 }, wren: { x: 350, y: 140 } }
    const spot = spotNextTo(project(taken), 'mira')!
    expect(Object.values(taken).some((c) => overlaps(c, spot))).toBe(false)
    expect(Math.hypot(spot.x - 100, spot.y - 50)).toBeLessThan(400)
  })

  it('never lands on a card in a crowd', () => {
    const crowd = Object.fromEntries(Array.from({ length: 49 }, (_, i) => [`e${i}`, { x: (i % 7) * 250, y: Math.floor(i / 7) * 90 }]))
    const spot = spotNextTo(project(crowd), 'e24')!
    expect(Object.values(crowd).some((c) => overlaps(c, spot))).toBe(false)
  })

  it('has nowhere to put it when the card is not there', () => {
    expect(spotNextTo(project({}), 'mira')).toBeNull()
  })

  it('works from the free layout while the canvas shows the storyline', () => {
    const p = project({ mira: { x: 100, y: 50 } })
    expect(spotNextTo({ ...p, canvas: { ...p.canvas, organized: true, organizedPositions: { mira: { x: 9000, y: 9000 } } } }, 'mira')).toEqual({ x: 350, y: 50 })
  })
})
