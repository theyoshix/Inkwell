// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest'
import { useProjectStore } from '@/features/project/projectStore'
import { createProjectFromTemplate } from '@/features/project/templates'
import { docToText, textToDoc } from '@/lib/text/words'
import { useSnapshotStore } from './snapshotStore'

const chapterText = (id: string) => docToText(useProjectStore.getState().project.chapters[id].content).trim()

describe('snapshots', () => {
  let chapterId: string

  beforeEach(async () => {
    localStorage.clear()
    // Browser repository (not Tauri): snapshots go to localStorage.
    await useProjectStore.getState().createProject(createProjectFromTemplate('blank', 'Test', ''), 'localStorage')
    chapterId = useProjectStore.getState().project.chapterOrder[0]
    useProjectStore.getState().updateChapter(chapterId, { content: textToDoc('First draft.'), wordCount: 2 })
  })

  it('takes, restores (keeping a backup) and deletes', async () => {
    const store = useSnapshotStore.getState()
    const snap = await store.take(chapterId, 'v1')
    expect(snap).toMatchObject({ label: 'v1', wordCount: 2 })

    useProjectStore.getState().updateChapter(chapterId, { content: textToDoc('Second draft, longer.'), wordCount: 3 })
    await store.restore(snap!)
    expect(chapterText(chapterId)).toBe('First draft.')

    const list = useSnapshotStore.getState().byChapter[chapterId]
    expect(list.map((s) => s.label)).toEqual(['Before restoring "v1"', 'v1'])
    expect(docToText(list[0].content).trim()).toBe('Second draft, longer.')

    await store.remove(list[1])
    expect(useSnapshotStore.getState().byChapter[chapterId].map((s) => s.label)).toEqual(['Before restoring "v1"'])
  })

  it('persists to storage and reloads', async () => {
    await useSnapshotStore.getState().take(chapterId, 'kept')
    useSnapshotStore.setState({ byChapter: {} })
    await useSnapshotStore.getState().load(chapterId)
    expect(useSnapshotStore.getState().byChapter[chapterId].map((s) => s.label)).toEqual(['kept'])
  })
})
