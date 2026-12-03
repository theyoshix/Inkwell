// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest'
import type { Chapter, Project } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { createProjectFromTemplate } from '@/features/project/templates'
import { useSnapshotStore } from '@/features/snapshots/snapshotStore'
import { docToText } from '@/lib/text/words'
import { compareVersion, newVersion, versionNameProblem } from './versions'
import { deleteVersion, loadVersions, renameVersion, restoreChapterFrom, restoreVersion, tagVersion, useVersionsStore } from './versionsStore'

const chapter = (id: string, title: string, text: string): Chapter => ({
  id,
  title,
  synopsis: '',
  status: 'draft',
  content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] },
  wordCount: text.split(' ').length,
})
const book = (...chapters: Chapter[]): Pick<Project, 'chapters' | 'chapterOrder'> => ({
  chapterOrder: chapters.map((c) => c.id),
  chapters: Object.fromEntries(chapters.map((c) => [c.id, c])),
})

describe('comparing with a version', () => {
  const one = chapter('c1', 'Hollowmere', 'Mira left.')
  const two = chapter('c2', 'Ashfall', 'Ash fell on the road.')

  it('finds nothing when nothing changed', () => {
    expect(compareVersion(book(one, two), book(one, two))).toMatchObject({ same: true, added: [], removed: [], changed: [], reordered: false, wordsThen: 7, wordsNow: 7 })
  })

  it('finds chapters written, cut, rewritten, renamed and moved since', () => {
    const three = chapter('c3', 'Embers', 'Then the fire.')
    const changes = compareVersion(book(one, two), book(three, { ...one, title: 'Hollow Mere', content: chapter('c1', '', 'Mira left at dawn.').content }))
    expect(changes.added).toEqual([{ id: 'c3', number: 1, title: 'Embers' }])
    expect(changes.removed).toEqual([{ id: 'c2', number: 2, title: 'Ashfall' }])
    expect(changes.changed).toMatchObject([{ id: 'c1', number: 2, title: 'Hollow Mere', titleThen: 'Hollowmere', comparison: { addedWords: 2, removedWords: 0 } }])
    expect(changes.reordered).toBe(false)
    expect(compareVersion(book(one, two), book(two, one))).toMatchObject({ same: false, reordered: true, changed: [] })
  })

  it('keeps names new among the book’s versions', () => {
    const versions = [{ id: 'v1', name: 'First draft' }]
    expect(versionNameProblem('  ', versions)).toBe('Give the version a name.')
    expect(versionNameProblem('first DRAFT ', versions)).toBe('There’s already a version called “first DRAFT”.')
    expect(versionNameProblem('First draft', versions, 'v1')).toBeNull()
  })

  it('keeps the book without its pictures', () => {
    const project = { ...createProjectFromTemplate('blank', 'Book', ''), images: { img1: { id: 'img1', name: 'a', mime: 'image/png', data: 'x' } } } as unknown as Project
    const v = newVersion(' Draft ', project, new Date('2026-12-01T10:00:00Z'))
    expect(v).toMatchObject({ name: 'Draft', takenAt: '2026-12-01T10:00:00.000Z' })
    expect(v.project).not.toHaveProperty('images')
  })
})

describe('the book’s versions (browser storage)', () => {
  const state = () => useProjectStore.getState()
  beforeEach(async () => {
    localStorage.clear()
    useVersionsStore.setState({ versions: null, error: undefined })
    const project = createProjectFromTemplate('blank', 'Book', '')
    const id = project.chapterOrder[0]
    project.chapters[id] = { ...chapter(id, 'Hollowmere', 'Mira left.') }
    await state().createProject(project, 'localStorage')
    await loadVersions()
  })

  it('tags, lists, renames and deletes versions, refusing a name in use', async () => {
    await tagVersion('First draft')
    await expect(tagVersion('first draft')).rejects.toThrow('There’s already a version called “first draft”.')
    const second = await tagVersion('Second draft')
    useVersionsStore.setState({ versions: null })
    await loadVersions()
    expect(useVersionsStore.getState().versions!.map((v) => v.name).sort()).toEqual(['First draft', 'Second draft'])

    await renameVersion(second.id, 'Draft two')
    await loadVersions()
    expect(useVersionsStore.getState().versions!.map((v) => v.name).sort()).toEqual(['Draft two', 'First draft'])
    await deleteVersion(second.id)
    await loadVersions()
    expect(useVersionsStore.getState().versions!.map((v) => v.name)).toEqual(['First draft'])
  })

  it('goes back to a version as one undo step', async () => {
    const id = state().project.chapterOrder[0]
    const v = await tagVersion('Start')
    state().change((p) => ({ ...p, title: 'Renamed book', codex: { e1: { id: 'e1', kind: 'character', name: 'Mira', aliases: [], summary: '', fields: {} } } }), { label: 'edit' })
    state().updateChapter(id, { content: chapter(id, '', 'Mira left at dawn.').content, wordCount: 4 })
    // Changes in one tick are one undo step; going back comes later.
    await new Promise((r) => setTimeout(r, 0))
    restoreVersion(v.id)
    expect(state().project.title).toBe('Book')
    expect(state().project.codex).toEqual({})
    expect(docToText(state().project.chapters[id].content).trim()).toBe('Mira left.')
    state().undo()
    expect(state().project.title).toBe('Renamed book')
  })

  it('brings back one chapter, keeping a snapshot of it first', async () => {
    const id = state().project.chapterOrder[0]
    const v = await tagVersion('Start')
    state().updateChapter(id, { title: 'Hollow', content: chapter(id, '', 'Mira left at dawn.').content, wordCount: 4 })
    await restoreChapterFrom(v.id, id)
    expect(state().project.chapters[id]).toMatchObject({ title: 'Hollowmere', wordCount: 2 })
    expect(useSnapshotStore.getState().byChapter[id].find((s) => s.label === 'Before bringing back “Start”')).toMatchObject({ title: 'Hollow', wordCount: 4 })
  })
})
