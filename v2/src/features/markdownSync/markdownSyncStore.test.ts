// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest'
import { useProjectStore } from '@/features/project/projectStore'
import { createProjectFromTemplate } from '@/features/project/templates'
import { useSnapshotStore } from '@/features/snapshots/snapshotStore'
import { docToText } from '@/lib/text/words'
import { bringInMarkdown, keepInkwellText, setMarkdownSync, syncMarkdown, useMarkdownSyncStore } from './markdownSyncStore'
import { syncFolderFor } from './syncFolder'

const state = () => useProjectStore.getState()
const folder = () => syncFolderFor('localStorage')

beforeEach(async () => {
  localStorage.clear()
  useMarkdownSyncStore.setState({ changed: [], files: 0, error: undefined })
  const project = createProjectFromTemplate('blank', 'Book', '')
  const id = project.chapterOrder[0]
  project.chapters[id] = { ...project.chapters[id], title: 'Hollowmere', content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Mira left.' }] }] }, wordCount: 2 }
  await state().createProject(project, 'localStorage')
})

describe('the Markdown folder (browser storage)', () => {
  it('writes nothing until it’s turned on, then a file per chapter and the manifest', async () => {
    await syncMarkdown()
    expect(await folder().list()).toEqual([])
    await setMarkdownSync(true)
    expect(state().project.markdownSync).toBe(true)
    expect((await folder().list()).sort()).toEqual(['.inkwell-sync.json', '01 Hollowmere.md'])
    expect(await folder().read('01 Hollowmere.md')).toContain('# Hollowmere\n\nMira left.')
    expect(useMarkdownSyncStore.getState()).toMatchObject({ files: 1, changed: [] })
  })

  it('follows a renamed chapter after the next save', async () => {
    await setMarkdownSync(true)
    state().updateChapter(state().project.chapterOrder[0], { title: 'Hollow Mere' })
    await state().saveNow()
    await syncMarkdown()
    expect((await folder().list()).sort()).toEqual(['.inkwell-sync.json', '01 Hollow Mere.md'])
  })

  it('brings in a file changed elsewhere, keeping a snapshot of Inkwell’s text', async () => {
    await setMarkdownSync(true)
    const id = state().project.chapterOrder[0]
    const text = (await folder().read('01 Hollowmere.md'))!
    await folder().write('01 Hollowmere.md', text.replace('# Hollowmere', '# Hollow').replace('Mira left.', 'Mira left at *dawn*.'))
    await syncMarkdown()
    expect(useMarkdownSyncStore.getState().changed.map((c) => c.chapterId)).toEqual([id])

    await bringInMarkdown(id)
    const chapter = state().project.chapters[id]
    expect(chapter.title).toBe('Hollow')
    expect(docToText(chapter.content).trim()).toBe('Mira left at dawn.')
    expect(chapter.wordCount).toBe(4)
    expect(useSnapshotStore.getState().byChapter[id].find((s) => s.label === 'Before bringing in Markdown edits')).toMatchObject({ title: 'Hollowmere', wordCount: 2 })
    expect(useMarkdownSyncStore.getState().changed).toEqual([])
    expect((await folder().list()).sort()).toEqual(['.inkwell-sync.json', '01 Hollow.md'])
  })

  it('keeps Inkwell’s text, writing over the file', async () => {
    await setMarkdownSync(true)
    await folder().write('01 Hollowmere.md', 'scribbles')
    await syncMarkdown()
    expect(useMarkdownSyncStore.getState().changed).toHaveLength(1)
    await keepInkwellText(state().project.chapterOrder[0])
    expect(useMarkdownSyncStore.getState().changed).toEqual([])
    expect(await folder().read('01 Hollowmere.md')).toContain('Mira left.')
  })

  it('leaves the files when turned off', async () => {
    await setMarkdownSync(true)
    await setMarkdownSync(false)
    expect(state().project).not.toHaveProperty('markdownSync')
    expect(await folder().list()).toContain('01 Hollowmere.md')
    expect(useMarkdownSyncStore.getState().files).toBe(0)
  })
})
