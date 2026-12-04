// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest'
import { useProjectStore } from '@/features/project/projectStore'
import { projectRepository, seriesDirOf } from '@/features/project/repository'
import { createProjectFromTemplate } from '@/features/project/templates'
import { addBook, makeSeries, moveBookTo, renameSeries } from './seriesActions'

const state = () => useProjectStore.getState()

beforeEach(async () => {
  localStorage.clear()
  const project = createProjectFromTemplate('blank', 'Book One', 'A. Writer')
  project.codex = { mira: { id: 'mira', kind: 'character', name: 'Mira', aliases: [], summary: '', fields: {} } }
  await state().createProject(project, 'localStorage')
})

describe('series (browser storage)', () => {
  it('makes a series, adds a book sharing the world, and moves between them', async () => {
    const firstId = state().project.id
    await makeSeries('The Lantern Cycle', 'localStorage')
    expect(state().project.series).toMatchObject({ title: 'The Lantern Cycle', books: [{ id: firstId, title: 'Book One' }] })
    expect(state().location).toBe(`localStorage/series/${firstId}`)

    await addBook('Book Two')
    const secondId = state().project.id
    expect(secondId).not.toBe(firstId)
    expect(state().project.title).toBe('Book Two')
    expect(Object.keys(state().project.codex)).toEqual(['mira'])
    expect(state().project.series?.books.map((b) => b.title)).toEqual(['Book One', 'Book Two'])

    // An entry added in book two is in book one too.
    state().upsertCodexEntry({ id: 'voss', kind: 'character', name: 'Voss', aliases: [], summary: '', fields: {} })
    await state().openBook(firstId)
    expect(state().project.id).toBe(firstId)
    expect(Object.keys(state().project.codex).sort()).toEqual(['mira', 'voss'])
    expect(state().project.series?.books.map((b) => b.id)).toEqual([firstId, secondId])
    expect(state().history.past).toHaveLength(0)

    // Opening brings back the book open last.
    const opened = await projectRepository.pickAndOpen()
    expect(opened?.project.id).toBe(firstId)
  })

  it('renames the series and reorders its books, as undo steps', async () => {
    await makeSeries('Cycle', 'localStorage')
    await addBook('Two')
    const two = state().project.id
    renameSeries('  The Cycle ')
    expect(state().project.series?.title).toBe('The Cycle')
    renameSeries(' ')
    expect(state().project.series?.title).toBe('The Cycle')
    moveBookTo(two, 0)
    expect(state().project.series?.books[0].id).toBe(two)
    state().undo()
    expect(state().project.series?.books[1].id).toBe(two)
  })

  it('refuses a series without a name, or a book already in one', async () => {
    await expect(makeSeries(' ', 'localStorage')).rejects.toThrow('Give the series a name.')
    await makeSeries('Cycle', 'localStorage')
    await expect(makeSeries('Again', 'localStorage')).rejects.toThrow('already in a series')
  })
})

describe('series folders', () => {
  it('finds a book’s series folder two folders up', () => {
    expect(seriesDirOf('C:/Books/The Cycle/books/prj_1')).toBe('C:/Books/The Cycle')
    expect(seriesDirOf('C:\\Books\\The Cycle\\books\\prj_1\\')).toBe('C:/Books/The Cycle')
  })
})
