import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Chapter, CodexEntry, CodexKind, Project } from '@/domain/types'
import { mentionCount } from '@/lib/text/mentions'
import { findAppearances, focusRings, organizedPositions, SPINE } from './storyMap'

// The real count, watched: how often the prose is read matters too.
vi.mock('@/lib/text/mentions', async (original) => {
  const real = await original<typeof import('@/lib/text/mentions')>()
  return { ...real, mentionCount: vi.fn(real.mentionCount) }
})

const chapter = (id: string, text: string): Chapter => ({
  id,
  title: `Chapter ${id}`,
  synopsis: '',
  status: 'draft',
  content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] },
  wordCount: text.split(' ').length,
})
const entry = (id: string, kind: CodexKind, name: string, aliases: string[] = []): CodexEntry => ({ id, kind, name, aliases, summary: '', fields: {} })

/** Three chapters: Mira and Voss in 1, Voss and the Lantern in 2 (Voss twice), nobody in 3. Hollowmere is never mentioned. */
const project: Project = {
  formatVersion: 2,
  id: 'p',
  title: 'Test',
  author: '',
  chapterOrder: ['c1', 'c2', 'c3'],
  chapters: {
    c1: chapter('c1', 'Mira ran. The captain followed.'),
    c2: chapter('c2', 'Voss lifted the lantern. Voss smiled.'),
    c3: chapter('c3', 'Rain.'),
  },
  codex: {
    mira: entry('mira', 'character', 'Mira'),
    voss: entry('voss', 'character', 'Captain Voss', ['Voss', 'the captain']),
    lantern: entry('lantern', 'item', 'Ember Lantern', ['lantern']),
    town: entry('town', 'location', 'Hollowmere'),
  },
  relationships: [{ id: 'r1', from: 'mira', to: 'town', label: '' }],
  canvas: { positions: {} },
}

describe('findAppearances', () => {
  it('finds who appears where by name and alias', () => {
    const apps = findAppearances(project)
    expect([...apps.byChapter.c1].sort()).toEqual(['mira', 'voss'])
    expect(apps.byChapter.c2).toEqual(['voss', 'lantern']) // Voss twice, the lantern once
    expect(apps.byChapter.c3).toEqual([])
    expect(apps.byEntry.voss).toEqual(['c1', 'c2'])
    expect(apps.byEntry.town).toEqual([])
  })

  describe('after an edit', () => {
    const edited = (id: string, patch: Partial<CodexEntry>): Project => ({ ...project, codex: { ...project.codex, [id]: { ...project.codex[id], ...patch } } })
    beforeEach(() => {
      findAppearances(project)
      vi.mocked(mentionCount).mockClear()
    })

    it("doesn't read the book again for a summary or a detail, and gives the same answer back", () => {
      const apps = findAppearances(edited('voss', { summary: 'Reads ash.', fields: { Role: 'Hunter' } }))
      expect(apps).toBe(findAppearances(project))
      expect(mentionCount).not.toHaveBeenCalled()
    })

    it('looks only for an entry whose names changed', () => {
      const apps = findAppearances(edited('town', { aliases: ['Rain'] }))
      expect(apps.byEntry.town).toEqual(['c3'])
      expect(apps.byEntry.voss).toEqual(['c1', 'c2'])
      expect(mentionCount).toHaveBeenCalledTimes(3) // once a chapter
    })
  })
})

describe('organizedPositions', () => {
  const apps = findAppearances(project)
  const pos = organizedPositions(project, apps)

  it('puts chapters on the spine in story order', () => {
    expect(pos.c1).toEqual({ x: 0, y: 0 })
    expect(pos.c2).toEqual({ x: SPINE.column, y: 0 })
    expect(pos.c3).toEqual({ x: 2 * SPINE.column, y: 0 })
  })

  it('puts each entry under the chapter it appears in most, and the rest after the last chapter', () => {
    expect(pos.mira.x).toBe(0) // only in chapter 1
    expect(pos.voss.x).toBe(SPINE.column) // twice in chapter 2, once in 1
    expect(pos.lantern.x).toBe(SPINE.column)
    expect(pos.voss.y).toBeLessThan(pos.lantern.y) // people before things
    expect(pos.town.x).toBeGreaterThan(pos.c3.x) // never mentioned
  })

  it("stacks a busy chapter's entries straight down its own column", () => {
    const many: Project = {
      ...project,
      codex: Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`e${i}`, entry(`e${i}`, 'character', `Name${i}`)])),
      chapters: { ...project.chapters, c1: chapter('c1', Array.from({ length: 10 }, (_, i) => `Name${i}`).join(' ')) },
    }
    const p = organizedPositions(many, findAppearances(many))
    const xs = new Set(Array.from({ length: 10 }, (_, i) => p[`e${i}`].x))
    expect([...xs]).toEqual([0]) // never into chapter 2's column
  })

  it("keeps the writer's nudges", () => {
    expect(organizedPositions(project, apps, { mira: { x: 5, y: 500 } }).mira).toEqual({ x: 5, y: 500 })
  })
})

describe('focusRings', () => {
  const apps = findAppearances(project)

  it('lights up an entry, its chapters and links; softer, who shares those chapters', () => {
    const { primary, secondary } = focusRings('voss', project, apps)
    expect([...primary].sort()).toEqual(['c1', 'c2', 'voss'])
    expect([...secondary].sort()).toEqual(['lantern', 'mira'])
  })

  it("lights up a chapter and what's in it; softer, what those are linked to", () => {
    const { primary, secondary } = focusRings('c1', project, apps)
    expect([...primary].sort()).toEqual(['c1', 'mira', 'voss'])
    expect([...secondary]).toEqual(['town'])
  })

  it('lights up chapters linked to a chapter in focus', () => {
    const linked = { ...project, relationships: [...project.relationships, { id: 'r2', from: 'c3', to: 'c1', label: '' }] }
    expect(focusRings('c1', linked, apps).primary.has('c3')).toBe(true)
  })

  it('counts direct links as primary', () => {
    expect(focusRings('mira', project, apps).primary.has('town')).toBe(true)
  })
})
