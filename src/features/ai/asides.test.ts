import { describe, expect, it } from 'vitest'
import type { Chapter, Project } from '@/domain/types'
import { findAppearances } from '@/features/canvas/storyMap'
import { noticeAsides, type AsideStart } from './asides'

const chapter = (id: string, text: string, extra: Partial<Chapter> = {}): Chapter => ({
  id, title: `Ch ${id}`, synopsis: '', status: 'draft', wordCount: text.split(' ').length,
  content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] }, ...extra,
})

const base = (chapters: Chapter[], extra: Partial<Project> = {}): Project => ({
  formatVersion: 2, id: 'p', title: 'T', author: '',
  chapterOrder: chapters.map((c) => c.id),
  chapters: Object.fromEntries(chapters.map((c) => [c.id, c])),
  codex: { voss: { id: 'voss', kind: 'character', name: 'Voss', aliases: [], summary: '', fields: {} } },
  relationships: [], canvas: { positions: {} }, ...extra,
})

const TODAY = '2026-11-30'
const kinds = (p: Project, ch: string, start: Partial<AsideStart> = {}, sitting = 0) =>
  noticeAsides(p, ch, { chapterWords: 0, todayWords: 0, sittingWords: 0, ...start }, TODAY, findAppearances(p), sitting).map((a) => a.kind)

describe('noticeAsides', () => {
  it('celebrates a chapter target only when it was crossed this visit', () => {
    const p = base([chapter('c1', 'one two three four five', { target: 5 })])
    expect(kinds(p, 'c1', { chapterWords: 3, todayWords: 0 })).toEqual(['target'])
    expect(kinds(p, 'c1', { chapterWords: 5, todayWords: 0 })).toEqual([])
  })

  it("notices today's words once the daily goal is met", () => {
    const p = base([chapter('c1', 'words')], { goals: { dailyWords: 500 }, writingLog: { [TODAY]: 520 } })
    expect(kinds(p, 'c1', { chapterWords: 0, todayWords: 480 })).toEqual(['daily'])
    expect(kinds(p, 'c1', { chapterWords: 0, todayWords: 510 })).toEqual([])
  })

  it('points out a recurring character missing for three chapters', () => {
    const p = base([chapter('c1', 'Voss ran.'), chapter('c2', 'Voss hid.'), chapter('c3', 'Rain.'), chapter('c4', 'Wind.'), chapter('c5', 'Snow.')])
    const asides = noticeAsides(p, 'c5', { chapterWords: 99, todayWords: 0, sittingWords: 0 }, TODAY, findAppearances(p), 0)
    expect(asides).toEqual([
      { kind: 'absent', text: "Voss hasn't come up since chapter 2.", cardId: 'voss', followUps: ['Where could Voss come back in?', 'What has Voss been doing offstage?'] },
    ])
  })

  it('says nothing about someone seen once, recently, or written in later', () => {
    const once = base([chapter('c1', 'Voss ran.'), chapter('c2', 'Rain.'), chapter('c3', 'Rain.'), chapter('c4', 'Rain.')])
    expect(kinds(once, 'c4', { chapterWords: 99, todayWords: 0 })).toEqual([])
    const recent = base([chapter('c1', 'Voss ran.'), chapter('c2', 'Voss hid.'), chapter('c3', 'Rain.')])
    expect(kinds(recent, 'c3', { chapterWords: 99, todayWords: 0 })).toEqual([])
    const later = base([chapter('c1', 'Voss.'), chapter('c2', 'Voss.'), chapter('c3', 'Rain.'), chapter('c4', 'Rain.'), chapter('c5', 'Rain.'), chapter('c6', 'Voss.')])
    expect(kinds(later, 'c5', { chapterWords: 99, todayWords: 0 })).toEqual([])
  })

  it('marks every 500 words of a sitting, once crossed during this visit', () => {
    const p = base([chapter('c1', 'words')])
    expect(kinds(p, 'c1', { chapterWords: 99, sittingWords: 420 }, 510)).toEqual(['sitting'])
    expect(kinds(p, 'c1', { chapterWords: 99, sittingWords: 520 }, 900)).toEqual([])
    expect(kinds(p, 'c1', { chapterWords: 99, sittingWords: 980 }, 1001)).toEqual(['sitting'])
    expect(kinds(p, 'c1', { chapterWords: 99, sittingWords: 0 }, 499)).toEqual([])
  })
})

describe('quiet plot threads', () => {
  it('mentions a thread that has not been picked up for a while', () => {
    const chapters = ['c1', 'c2', 'c3', 'c4', 'c5'].map((id, i) => chapter(id, 'words', i === 0 ? { threads: ['th'] } : {}))
    const p = base(chapters, { threads: { th: { id: 'th', name: 'The heist', color: 'rose' } } })
    const out = noticeAsides(p, 'c5', { chapterWords: 0, todayWords: 0, sittingWords: 0 }, TODAY, findAppearances(p), 0)
    expect(out.find((a) => a.kind === 'thread')?.text).toBe("“The heist” hasn't been picked up since chapter 1.")
    expect(kinds(p, 'c3')).not.toContain('thread')
  })
})
