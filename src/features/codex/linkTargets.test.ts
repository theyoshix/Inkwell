import { describe, expect, it } from 'vitest'
import type { CodexEntry, Project } from '@/domain/types'
import { linkTargets } from './linkTargets'

const entry = (id: string, name: string, aliases: string[] = []): CodexEntry => ({ id, kind: 'character', name, aliases, summary: '', fields: {} })
const chapter = (id: string, title: string) => ({ id, title, synopsis: '', content: { type: 'doc' }, status: 'draft' as const })
const project = {
  formatVersion: 2, id: 'p', title: 'T', author: '',
  chapterOrder: ['c1', 'c2'],
  chapters: { c1: chapter('c1', 'The Wake'), c2: chapter('c2', '') },
  codex: { mira: entry('mira', 'Mira', ['the lantern-keeper']), voss: entry('voss', 'Voss', ['the Captain']), anna: entry('anna', 'Anna'), who: entry('who', '') },
  relationships: [{ id: 'r', from: 'voss', to: 'mira', label: '' }],
  canvas: { positions: {} },
} as unknown as Project
const labels = (q: string) => {
  const found = linkTargets(project, 'mira', q)
  return [...found.entries, ...found.chapters].map((t) => t.label)
}

describe('linkTargets', () => {
  it('starts with everything not linked yet: entries by name, then chapters in order', () => {
    expect(labels('')).toEqual(['Anna', 'Unnamed character', 'The Wake', 'Untitled'])
  })

  it('finds entries by any of their names, and says which are linked already', () => {
    const { entries, fresh } = linkTargets(project, 'mira', 'captain')
    expect(entries.map((t) => [t.id, t.linked])).toEqual([['voss', true]])
    // Part of one of his names, not all of it: it could still be someone new.
    expect(fresh).toBe('captain')
  })

  it('finds chapters by title or number', () => {
    expect(labels('wake')).toEqual(['The Wake'])
    expect(labels('2')).toEqual(['Untitled'])
    expect(labels('chapter 1')).toEqual(['The Wake'])
  })

  it('offers a name nobody has as a new one', () => {
    expect(linkTargets(project, 'mira', '  Old   Wren ').fresh).toBe('Old Wren')
    expect(linkTargets(project, 'mira', 'ANNA').fresh).toBeNull()
    // Nor the entry's own names.
    expect(linkTargets(project, 'mira', 'mira').fresh).toBeNull()
    expect(linkTargets(project, 'mira', 'The Lantern-Keeper').fresh).toBeNull()
    expect(linkTargets(project, 'mira', ' ').fresh).toBeNull()
  })
})
