import { describe, expect, it } from 'vitest'
import type { JSONContent } from '@tiptap/react'
import type { Chapter, Project } from '@/domain/types'
import { buildTimeline } from '@/features/timeline/timeline'
import { OPENING_SCENE } from '@/features/scenes/scenes'
import { addThread, chapterHasThread, deleteThread, editThread, QUIET_FOR, quietThreads, threadList, threadPresence, threadsOf, toggleThread } from './threads'

const p = (text: string): JSONContent => ({ type: 'paragraph', content: [{ type: 'text', text }] })
const chapter = (id: string, ...content: JSONContent[]): Chapter => ({
  id, title: `Ch ${id}`, synopsis: '', status: 'draft', wordCount: 1, content: { type: 'doc', content: content.length ? content : [p('words')] },
})
const project = (chapters: Chapter[]): Project => ({
  formatVersion: 2, id: 'p', title: 'T', author: '',
  chapterOrder: chapters.map((c) => c.id),
  chapters: Object.fromEntries(chapters.map((c) => [c.id, c])),
  codex: {}, relationships: [], canvas: { positions: {} },
})
const sixChapters = () => project(['c1', 'c2', 'c3', 'c4', 'c5', 'c6'].map((id) => chapter(id)))

describe('plot threads', () => {
  it('adds threads with the least-used color, trimmed', () => {
    let pr = sixChapters()
    const a = addThread(pr, '  The heist ')
    pr = a.project
    const b = addThread(pr, 'Romance')
    expect(pr.threads?.[a.id]).toMatchObject({ name: 'The heist' })
    expect(b.project.threads?.[b.id]?.color).not.toBe(pr.threads?.[a.id]?.color)
    expect(threadList(b.project).map((t) => t.name)).toEqual(['The heist', 'Romance'])
  })

  it('renames and recolors, ignoring unknown ids', () => {
    const { project: pr, id } = addThread(sixChapters(), 'A')
    expect(editThread(pr, id, { name: 'B', color: 'green' }).threads?.[id]).toMatchObject({ name: 'B', color: 'green' })
    expect(editThread(pr, 'nope', { name: 'B' })).toBe(pr)
  })

  it('tags and untags chapters and scenes, leaving nothing empty behind', () => {
    const { project: pr, id } = addThread(sixChapters(), 'A')
    const on = toggleThread(toggleThread(pr, 'c2', id), 'c3', id, 'sx')
    expect(threadsOf(on.chapters.c2)).toEqual([id])
    expect(threadsOf(on.chapters.c3, 'sx')).toEqual([id])
    expect(chapterHasThread(on.chapters.c3, id)).toBe(true)
    const off = toggleThread(toggleThread(on, 'c2', id), 'c3', id, 'sx')
    expect(off.chapters.c2.threads).toBeUndefined()
    expect(off.chapters.c3.sceneThreads).toBeUndefined()
    expect(toggleThread(pr, 'c2', 'unknown')).toBe(pr)
  })

  it('deletes a thread and every tag of it', () => {
    let { project: pr, id } = addThread(sixChapters(), 'A')
    const other = addThread(pr, 'B')
    pr = toggleThread(toggleThread(toggleThread(other.project, 'c1', id), 'c1', other.id), 'c2', id, OPENING_SCENE)
    const gone = deleteThread(pr, id)
    expect(gone.threads?.[id]).toBeUndefined()
    expect(gone.chapters.c1.threads).toEqual([other.id])
    expect(gone.chapters.c2.sceneThreads).toBeUndefined()
  })

  it('reads where a thread runs: whole chapters, or numbered scenes', () => {
    const hr = { type: 'horizontalRule', attrs: { id: 'b1' } }
    const base = project([chapter('c1'), chapter('c2', p('one'), hr, p('two'))])
    const { project: pr, id } = addThread(base, 'A')
    const tagged = toggleThread(toggleThread(pr, 'c1', id), 'c2', id, 'b1')
    expect(threadPresence(tagged, id)).toEqual({ c1: { whole: true, scenes: [], of: 1 }, c2: { whole: false, scenes: [2], of: 2 } })
  })

  it('finds threads gone quiet for a while, and not ones that come back', () => {
    const { project: pr, id } = addThread(sixChapters(), 'A')
    const tagged = toggleThread(pr, 'c1', id)
    expect(quietThreads(tagged, `c${1 + QUIET_FOR}`).map((q) => q.last)).toEqual([0])
    expect(quietThreads(tagged, `c${QUIET_FOR}`)).toEqual([])
    expect(quietThreads(toggleThread(tagged, 'c6', id), 'c5')).toEqual([])
    expect(quietThreads(tagged, 'c1')).toEqual([])
  })
})

describe('thread lanes on the timeline', () => {
  it('shows tagged threads as lanes and counts the untagged ones', () => {
    const hr = { type: 'horizontalRule', attrs: { id: 'b1' } }
    const base = project([chapter('c1'), chapter('c2', p('one'), hr, p('two'))])
    const a = addThread(base, 'A')
    const b = addThread(a.project, 'B')
    const pr = toggleThread(toggleThread(b.project, 'c1', a.id), 'c2', a.id)
    const t = buildTimeline(pr, 'threads')
    expect(t.unmentioned).toBe(1)
    expect(t.lanes).toHaveLength(1)
    expect(t.lanes[0]).toMatchObject({ entryId: a.id, kind: 'thread', color: a.project.threads?.[a.id]?.color, chapterCount: 2, mentions: { c1: 1, c2: 2 } })
    expect(t.lanes[0].scenes).toEqual({ c2: { of: 2, in: [1, 2] } })
  })
})
