import { describe, expect, it } from 'vitest'
import type { Project } from '@/domain/types'
import { carryOn, emptyHistory, HISTORY_LIMIT, MERGE_MS, record, redo, settle, undo } from './history'

const project = (title: string, prose = 'text'): Project => ({
  formatVersion: 2, id: 'p', title, author: '', chapterOrder: ['c'],
  chapters: { c: { id: 'c', title: 'Ch', synopsis: '', status: 'draft', wordCount: prose.length, content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: prose }] }] } } },
  codex: {}, relationships: [], canvas: { positions: {} },
})

describe('history', () => {
  it('undoes and redoes a change', () => {
    const a = project('A')
    const b = project('B')
    const h = record(emptyHistory(), a, 'rename', { now: 0, sameTick: false })
    const back = undo(h, b)!
    expect(back.project.title).toBe('A')
    expect(back.label).toBe('rename')
    const again = redo(back.history, back.project)!
    expect(again.project.title).toBe('B')
    expect(undo(emptyHistory(), a)).toBeNull()
  })

  it('never rolls back prose or word counts', () => {
    const before = project('A', 'old words')
    const live = { ...project('B', 'new words written since'), writingLog: { '2026-11-30': 40 } }
    const back = undo(record(emptyHistory(), before, 'rename', { now: 0, sameTick: false }), live)!
    expect(back.project.title).toBe('A')
    expect(back.project.chapters.c.wordCount).toBe(live.chapters.c.wordCount)
    expect(back.project.writingLog).toEqual(live.writingLog)
  })

  it('joins changes in one action, and typing in one field', () => {
    const p = project('A')
    let h = record(emptyHistory(), p, 'add card', { now: 0, sameTick: false })
    h = record(h, project('x'), 'move card', { now: 0, sameTick: true })
    expect(h.past).toHaveLength(1)
    h = record(h, project('y'), 'edit', { key: 'entry:1', now: 10, sameTick: false })
    h = record(h, project('z'), 'edit', { key: 'entry:1', now: 10 + MERGE_MS - 1, sameTick: false })
    expect(h.past).toHaveLength(2)
    h = record(h, project('w'), 'edit', { key: 'entry:1', now: 10 + 3 * MERGE_MS, sameTick: false })
    expect(h.past).toHaveLength(3)
    // The joined step goes back to before its first change.
    expect(h.past[0].project.title).toBe('A')
  })

  it("carries a new card's step on to its name, however long the naming takes", () => {
    let h = record(emptyHistory(), project('before'), 'add character', { now: 0, sameTick: false })
    h = carryOn(h)
    h = record(h, project('unnamed'), 'edit', { key: 'entry:1', now: 60_000, sameTick: false })
    expect(h.past).toHaveLength(1)
    expect(h.past[0].label).toBe('add character')
    h = record(h, project('named'), 'edit', { key: 'entry:2', now: 60_001, sameTick: false })
    expect(h.past).toHaveLength(2)
  })

  it('forgets what was undone once something new happens, and keeps a limit', () => {
    let h = record(emptyHistory(), project('A'), 'one', { now: 0, sameTick: false })
    h = undo(h, project('B'))!.history
    expect(h.future).toHaveLength(1)
    h = record(h, project('A'), 'two', { now: 5000, sameTick: false })
    expect(h.future).toHaveLength(0)
    for (let i = 0; i < HISTORY_LIMIT + 20; i++) h = record(h, project(String(i)), 'step', { now: 10_000 + i * 10_000, sameTick: false })
    expect(h.past).toHaveLength(HISTORY_LIMIT)
  })

  it('never takes away a chapter that has writing, even undoing its creation', () => {
    const before = project('A')
    const live: Project = {
      ...before,
      chapterOrder: ['n', 'c'],
      chapters: { ...before.chapters, n: { id: 'n', title: 'New', synopsis: '', status: 'draft', wordCount: 800, content: { type: 'doc', content: [] } } },
    }
    const back = undo(record(emptyHistory(), before, 'add chapter', { now: 0, sameTick: false }), live)!
    expect(back.project.chapters.n?.wordCount).toBe(800)
    expect(back.project.chapterOrder).toEqual(['n', 'c'])
    // An empty new chapter does go.
    const empty = { ...live, chapters: { ...live.chapters, n: { ...live.chapters.n, wordCount: 0 } } }
    expect(undo(record(emptyHistory(), before, 'add chapter', { now: 0, sameTick: false }), empty)!.project.chapters.n).toBeUndefined()
  })

  it('settles a carried-on step so the next change starts its own', () => {
    let h = carryOn(record(emptyHistory(), project('A'), 'add region', { now: 0, sameTick: false }))
    h = settle(h)
    h = record(h, project('B'), 'delete character', { now: 60_000, sameTick: false })
    expect(h.past).toHaveLength(2)
  })
})
