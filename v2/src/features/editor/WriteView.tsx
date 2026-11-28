import { CHAPTER_STATUSES } from '@/domain/chapterStatus'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { useAdjacentChapters } from '@/features/navigation/useAdjacentChapters'
import { useSnapshotStore } from '@/features/snapshots/snapshotStore'
import { Select } from '@/ui'
import { ChapterEditor } from './ChapterEditor'
import './editor.css'

/** Full-size, unscaled writing view. The canvas is never used for typing. */
export function WriteView() {
  const chapterId = useWorkspaceStore((s) => s.activeChapterId)
  const openChapter = useWorkspaceStore((s) => s.openChapter)
  const chapter = useProjectStore((s) => (chapterId ? s.project.chapters[chapterId] : undefined))
  const updateChapter = useProjectStore((s) => s.updateChapter)
  const { prev, next } = useAdjacentChapters(chapterId)

  if (!chapter) {
    return <div className="write-empty">Pick a chapter from the binder, or press Ctrl+K.</div>
  }

  return (
    <div className="write-view">
      <header className="write-header">
        <input
          className="write-title"
          value={chapter.title}
          onChange={(e) => updateChapter(chapter.id, { title: e.target.value })}
          aria-label="Chapter title"
        />
        <input
          className="write-synopsis"
          value={chapter.synopsis}
          placeholder="One-line synopsis (Lunaris reads this)"
          onChange={(e) => updateChapter(chapter.id, { synopsis: e.target.value })}
          aria-label="Chapter synopsis"
        />
        <div className="write-meta">
          <Select
            value={chapter.status}
            options={CHAPTER_STATUSES}
            onChange={(status) => updateChapter(chapter.id, { status })}
            ariaLabel="Chapter status"
          />
          <span data-tip={chapter.target ? `${Math.floor((chapter.wordCount / chapter.target) * 100)}% of the target (set in the outline)` : undefined}>
            {chapter.wordCount.toLocaleString()}{chapter.target ? ` / ${chapter.target.toLocaleString()}` : ''} words
          </span>
          <button
            className="write-snapshots"
            onClick={() => useSnapshotStore.getState().openPanel(chapter.id)}
            data-tip="Save or restore versions of this chapter"
          >
            Snapshots
          </button>
        </div>
      </header>

      <div className="write-page">
        <ChapterEditor key={chapter.id} chapter={chapter} />
      </div>

      <footer className="write-footer">
        <button disabled={!prev} onClick={() => prev && openChapter(prev.id)} data-tip="Previous chapter" data-tip-keys="Alt+↑">
          ← {prev?.title ?? 'Start'}
        </button>
        <button disabled={!next} onClick={() => next && openChapter(next.id)} data-tip="Next chapter" data-tip-keys="Alt+↓">
          {next?.title ?? 'End'} →
        </button>
      </footer>
    </div>
  )
}
