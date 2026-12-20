import { describe, expect, it, vi } from 'vitest'
import { browsingFs, folderNoteText } from './browseProjects'
import { describeFolderWith } from './repository'

describe('marking project folders in the browser', () => {
  it('says what a folder holds', () => {
    expect(folderNoteText({ location: 'x', kind: 'project', encrypted: false, title: 'The Ember Lantern', words: 1200, chapters: 1 })).toBe('The Ember Lantern · 1 chapter · 1,200 words')
    expect(folderNoteText({ location: 'x', kind: 'series', encrypted: false, title: 'Lanterns', words: 9, chapters: 4, books: 2 })).toBe('Lanterns · Series of 2 books · 9 words')
    expect(folderNoteText({ location: 'x', kind: 'project', encrypted: true, title: null, words: null, chapters: null })).toBe('Encrypted project')
  })

  it('reads a project through its own files only, each read once', async () => {
    const json = JSON.stringify({ title: 'Lantern', chapterOrder: ['a', 'b'], chapterMeta: { a: { wordCount: 5 }, b: { wordCount: 7 } } })
    const peek = vi.fn(async (path: string) => (path.replace(/\\/g, '/') === 'C:/me/Lantern/project.json' ? json : null))
    const fs = browsingFs(peek)
    expect(await describeFolderWith(fs, 'C:\\me\\Lantern')).toMatchObject({ kind: 'project', title: 'Lantern', words: 12, chapters: 2 })
    expect(peek.mock.calls.filter(([p]) => p.endsWith('project.json'))).toHaveLength(1)
    expect(await describeFolderWith(fs, 'C:\\me\\Notes')).toBeNull()
  })
})
