import { describe, expect, it } from 'vitest'
import type { Chapter, Project } from '@/domain/types'
import { activeStructure, beatPlacements, beatsOn, chapterPositions, placeBeat, setStructure, STRUCTURES, structureById } from './structures'
import { beatMessages, parseBeatSuggestions } from './suggestBeats'

const chapter = (id: string, wordCount: number, extra: Partial<Chapter> = {}): Chapter => ({
  id, title: `Ch ${id}`, synopsis: '', status: 'draft', wordCount, content: { type: 'doc', content: [] }, ...extra,
})
const project = (chapters: Chapter[], extra: Partial<Project> = {}): Project => ({
  formatVersion: 2, id: 'p', title: 'T', author: '',
  chapterOrder: chapters.map((c) => c.id),
  chapters: Object.fromEntries(chapters.map((c) => [c.id, c])),
  codex: {}, relationships: [], canvas: { positions: {} }, ...extra,
})
// Four chapters of 1,000 words: middles at 12.5%, 37.5%, 62.5% and 87.5%.
const book = () => project(['a', 'b', 'c', 'd'].map((id) => chapter(id, 1000)))

describe('structures', () => {
  it('have beat ids unique across every structure, in story order', () => {
    const ids = STRUCTURES.flatMap((s) => s.beats.map((b) => b.id))
    expect(new Set(ids).size).toBe(ids.length)
    for (const s of STRUCTURES) expect(s.beats.map((b) => b.at)).toEqual([...s.beats.map((b) => b.at)].sort((x, y) => x - y))
  })

  it('turn on and off, keeping placements', () => {
    let p = setStructure(book(), 'threeAct')
    p = placeBeat(p, 'ta-midpoint', 'c')
    expect(activeStructure(p)?.id).toBe('threeAct')
    expect(beatsOn(p, 'c').map((b) => b.id)).toEqual(['ta-midpoint'])
    p = setStructure(p, undefined)
    expect(activeStructure(p)).toBeUndefined()
    expect(beatsOn(p, 'c')).toEqual([])
    expect(beatsOn(setStructure(p, 'threeAct'), 'c').map((b) => b.id)).toEqual(['ta-midpoint'])
    expect(structureById('journey')?.name).toBe("Hero's journey")
  })

  it('take a chapter off a beat', () => {
    const p = placeBeat(placeBeat(setStructure(book(), 'threeAct'), 'ta-climax', 'd'), 'ta-climax', undefined)
    expect(p.structure?.beats).toEqual({})
  })

  it('place chapters by the middle of their words, or by order before any are written', () => {
    expect(chapterPositions(book())).toEqual({ a: 0.125, b: 0.375, c: 0.625, d: 0.875 })
    const empty = project([chapter('a', 0), chapter('b', 0)])
    expect(chapterPositions(empty)).toEqual({ a: 0.25, b: 0.75 })
  })

  it('say where a placed beat lands, and when it is well off its usual place', () => {
    let p = setStructure(book(), 'threeAct')
    p = placeBeat(placeBeat(placeBeat(p, 'ta-midpoint', 'c'), 'ta-inciting', 'd'), 'ta-climax', 'gone')
    const by = Object.fromEntries(beatPlacements(p).map((x) => [x.beat.id, x]))
    expect(by['ta-midpoint']).toMatchObject({ chapterId: 'c', lands: 0.625, drift: undefined })
    expect(by['ta-inciting']).toMatchObject({ chapterId: 'd', drift: 'late' })
    expect(by['ta-climax'].chapterId).toBeUndefined()
    expect(beatPlacements(book())).toEqual([])
  })
})

describe('beat suggestions', () => {
  const threeAct = structureById('threeAct')!

  it('send titles, synopses and scene summaries, never the prose', () => {
    const p = project([
      chapter('a', 10, {
        title: 'Arrival',
        synopsis: 'Mira reaches the city.',
        content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'SECRET PROSE' }] }] },
        sceneSummaries: { opening: 'She sees the tower.' },
      }),
    ])
    const text = beatMessages(p, threeAct).map((m) => m.content).join('\n')
    expect(text).toContain('1. "Arrival" (at 50% of the book)')
    expect(text).toContain('Synopsis: Mira reaches the city.')
    expect(text).toContain('Scene 1: She sees the tower.')
    expect(text).toContain('ta-midpoint: Midpoint')
    expect(text).not.toContain('SECRET PROSE')
  })

  it('read the reply: known beats, real chapters, the first of each, in story order', () => {
    const reply = '```json\n[{"beat":"ta-climax","chapter":4,"why":"The fight."},{"beat":"ta-midpoint","chapter":"3","why":" A reveal "},{"beat":"ta-midpoint","chapter":1},{"beat":"nope","chapter":1},{"beat":"ta-setup","chapter":9}]\n```'
    expect(parseBeatSuggestions(reply, book(), threeAct)).toEqual([
      { beatId: 'ta-midpoint', chapterId: 'c', why: 'A reveal' },
      { beatId: 'ta-climax', chapterId: 'd', why: 'The fight.' },
    ])
    expect(() => parseBeatSuggestions('no idea', book(), threeAct)).toThrow()
  })
})
