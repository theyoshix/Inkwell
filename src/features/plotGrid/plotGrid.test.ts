import { describe, expect, it } from 'vitest'
import type { Project } from '@/domain/types'
import { linkedNotes } from '@/features/ai/context/buildContext'
import { createProjectFromTemplate } from '@/features/project/templates'
import { addThread, chapterHasThread, deleteThread, moveThread, plotNotesOf, setPlotNote, threadList, toggleThread } from '@/features/threads/threads'
import { buildTimeline } from '@/features/timeline/timeline'
import { leaveBy, stepTo } from './moveInGrid'

const base = (): { p: Project; heist: string; feud: string; ch: string } => {
  const one = addThread(createProjectFromTemplate('sample', 'Test', ''), 'The heist')
  const two = addThread(one.project, 'The feud')
  return { p: two.project, heist: one.id, feud: two.id, ch: two.project.chapterOrder[0] }
}

describe('plot notes', () => {
  it('starting a note tags the chapter, so the thread shows in the timeline with its note', () => {
    const { p, heist, ch } = base()
    const next = setPlotNote(p, ch, heist, 'Mira hides the key')
    expect(next.chapters[ch].threads).toEqual([heist])
    expect(buildTimeline(next, 'threads').lanes[0].notes).toEqual({ [ch]: 'Mira hides the key' })
  })

  it('leaves the tag alone once there is a note, and when the note goes', () => {
    const { p, heist, ch } = base()
    const noted = setPlotNote(p, ch, heist, 'a')
    const untagged = toggleThread(noted, ch, heist)
    expect(chapterHasThread(setPlotNote(untagged, ch, heist, 'ab').chapters[ch], heist)).toBe(false)
    const cleared = setPlotNote(noted, ch, heist, ' ').chapters[ch]
    expect(cleared.plotNotes).toBeUndefined()
    expect(cleared.threads).toEqual([heist])
  })

  it("doesn't tag the whole chapter when a scene of it already carries the thread", () => {
    const { p, heist, ch } = base()
    const next = setPlotNote(toggleThread(p, ch, heist, 'opening'), ch, heist, 'x').chapters[ch]
    expect(next.threads).toBeUndefined()
    expect(next.plotNotes).toEqual({ [heist]: 'x' })
  })

  it('go with their thread when it is deleted, and only its own', () => {
    const { p, heist, feud, ch } = base()
    const both = setPlotNote(setPlotNote(p, ch, heist, 'x'), ch, feud, 'y')
    expect(deleteThread(both, heist).chapters[ch].plotNotes).toEqual({ [feud]: 'y' })
    expect(setPlotNote(p, ch, 'gone', 'x')).toBe(p)
  })

  it("follow the threads' order, which can be changed", () => {
    const { p, heist, feud, ch } = base()
    const both = setPlotNote(setPlotNote(p, ch, heist, 'x'), ch, feud, 'y')
    const moved = moveThread(both, feud, -1)
    expect(threadList(moved).map((t) => t.id)).toEqual([feud, heist])
    expect(plotNotesOf(moved, moved.chapters[ch]).map((n) => n.text)).toEqual(['y', 'x'])
    expect(moveThread(moved, feud, -1)).toBe(moved)
  })

  it("are among the writer's notes the companion can be given", () => {
    const { p, heist, ch } = base()
    expect(linkedNotes(setPlotNote(p, ch, heist, 'Mira hides the key'), ch).map((n) => n.text)).toEqual(['The heist: Mira hides the key'])
  })
})

describe('moving between cells', () => {
  it('leaves a note only at its edge, and never with text selected', () => {
    expect(leaveBy('ArrowDown', 3, 3, 3)).toEqual({ row: 1, column: 0 })
    expect(leaveBy('ArrowDown', 1, 1, 3)).toBeNull()
    expect(leaveBy('ArrowUp', 0, 0, 3)).toEqual({ row: -1, column: 0 })
    expect(leaveBy('ArrowLeft', 0, 0, 0)).toEqual({ row: 0, column: -1 })
    expect(leaveBy('ArrowRight', 0, 3, 3)).toBeNull()
    expect(leaveBy('a', 0, 0, 0)).toBeNull()
  })
  it('stops at the edges of the grid', () => {
    expect(stepTo({ row: 0, column: 1 }, { row: 1, column: 0 }, 2, 2)).toEqual({ row: 1, column: 1 })
    expect(stepTo({ row: 1, column: 1 }, { row: 1, column: 0 }, 2, 2)).toBeNull()
  })
})
