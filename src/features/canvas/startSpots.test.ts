import { describe, expect, it } from 'vitest'
import type { CodexEntry, CodexKind, Project } from '@/domain/types'
import { smallStory } from '@/testing/smallStory'
import { chapterStart, entryStarts, noteStart, startsClose, withPlaced } from './startSpots'

const entry = (id: string, kind: CodexKind): CodexEntry => ({ id, kind, name: id, aliases: [], summary: '', fields: {} })
const book = (entries: CodexEntry[], canvas: Project['canvas'] = { positions: {} }): Project => ({
  ...smallStory(),
  canvas,
  codex: Object.fromEntries(entries.map((e) => [e.id, e])),
})
const people = (n: number) => Array.from({ length: n }, (_, i) => entry(`p${i}`, 'character'))
const older = { positions: { p0: { x: 5, y: 5 } } }

describe('where cards start', () => {
  it('close: no card on another, and a new entry moves none of the others', () => {
    const list = [...people(7), entry('gate', 'location'), entry('key', 'item')]
    const before = entryStarts(book(list))
    expect(new Set(Object.values(before).map((s) => `${s.x},${s.y}`)).size).toBe(list.length)
    expect(entryStarts(book([...list, ...people(16).slice(7), entry('inn', 'location'), entry('oath', 'lore')]))).toMatchObject(before)
  })

  it('keeps the wide places in a book arranged before', () => {
    const p = book([...people(9), entry('gate', 'location')], older)
    expect(startsClose(p.canvas)).toBe(false)
    expect(entryStarts(p)).toMatchObject({ p8: { x: 8 * 260, y: 240 }, gate: { x: 0, y: 540 } })
    expect(chapterStart(p.canvas, 8, 9)).toEqual({ x: 0, y: 0 })
    expect(noteStart(p, 1)).toEqual({ x: 260, y: 990 })
    expect(withPlaced(p.canvas, { p1: { x: 1, y: 1 } }).close).toBeUndefined()
  })

  it('placing the first card leaves the rest where they were', () => {
    const p = book([...people(7), entry('gate', 'location')])
    const canvas = withPlaced(p.canvas, { p0: { x: 900, y: 900 } })
    expect(canvas).toEqual({ close: true, positions: { p0: { x: 900, y: 900 } } })
    expect(entryStarts({ ...p, canvas })).toEqual(entryStarts(p))
  })
})
