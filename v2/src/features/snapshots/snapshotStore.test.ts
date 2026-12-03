// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest'
import { useProjectStore } from '@/features/project/projectStore'
import { createProjectFromTemplate } from '@/features/project/templates'
import { docToText, textToDoc } from '@/lib/text/words'
import { currentSession } from './sessions'
import { useSnapshotStore } from './snapshotStore'

/** The writer's own snapshots (not the automatic "start of a sitting" ones). */
const taken = (id: string) => (useSnapshotStore.getState().byChapter[id] ?? []).filter((s) => !s.session)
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

    const list = taken(chapterId)
    expect(list.map((s) => s.label)).toEqual(['Before restoring "v1"', 'v1'])
    expect(docToText(list[0].content).trim()).toBe('Second draft, longer.')

    await store.remove(list[1])
    expect(taken(chapterId).map((s) => s.label)).toEqual(['Before restoring "v1"'])
  })

  it('persists to storage and reloads', async () => {
    await useSnapshotStore.getState().take(chapterId, 'kept')
    useSnapshotStore.setState({ byChapter: {} })
    await useSnapshotStore.getState().load(chapterId)
    expect(taken(chapterId).map((s) => s.label)).toEqual(['kept'])
  })

  it('keeps how a chapter stood when the sitting first changed it, once', async () => {
    // beforeEach's edit was the sitting's first change to the (empty) chapter.
    useProjectStore.getState().updateChapter(chapterId, { content: textToDoc('Third.'), wordCount: 1 })
    await useSnapshotStore.getState().load(chapterId)
    await new Promise((r) => setTimeout(r, 0))
    const auto = (useSnapshotStore.getState().byChapter[chapterId] ?? []).filter((s) => s.session)
    expect(auto).toHaveLength(1)
    expect(auto[0]).toMatchObject({ label: 'Start of a sitting', session: currentSession() })
    expect(docToText(auto[0].content).trim()).toBe('')
  })
})
