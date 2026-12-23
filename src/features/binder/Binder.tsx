import { useState, type MouseEvent } from 'react'
import { chapterName, moodFromOption, MOOD_OPTIONS, NO_MOOD } from '@/domain/chapterStatus'
import type { Chapter, ChapterStatus } from '@/domain/types'
import { useProjectStore, type SaveState } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { useSeriesStore } from '@/features/series/seriesStore'
import { MarkdownChangedLine } from '@/features/markdownSync/MarkdownSyncDialog'
import { useSnapshotStore } from '@/features/snapshots/snapshotStore'
import { localDay } from '@/features/stats/stats'
import { useStatsStore } from '@/features/stats/statsStore'
import { askDelete, askText, EmptyState, Icon, openContextMenu } from '@/ui'
import './binder.css'

/** Chapter list: click to open, drag to reorder. Always visible. */
export function Binder() {
  const project = useProjectStore((s) => s.project)
  const addChapter = useProjectStore((s) => s.addChapter)
  const moveChapter = useProjectStore((s) => s.moveChapter)
  const activeId = useWorkspaceStore((s) => s.activeChapterId)
  const view = useWorkspaceStore((s) => s.view)
  const openChapter = useWorkspaceStore((s) => s.openChapter)
  const [dragId, setDragId] = useState<string | null>(null)
  const [dropIndex, setDropIndex] = useState<number | null>(null)

  const chapterMenu = (e: MouseEvent, c: Chapter, index: number) => {
    const { updateChapter, deleteChapter } = useProjectStore.getState()
    const statuses: ChapterStatus[] = ['draft', 'revising', 'done']
    openContextMenu(e, [
      { label: 'Open', onSelect: () => openChapter(c.id) },
      {
        label: 'Rename…',
        onSelect: async () => {
          const title = await askText({ title: 'Rename chapter', label: 'Title', initial: c.title, confirmLabel: 'Rename' })
          if (title) updateChapter(c.id, { title })
        },
      },
      { kind: 'separator' },
      { kind: 'heading', label: 'Status' },
      ...statuses.map((status) => ({
        label: status[0].toUpperCase() + status.slice(1),
        checked: c.status === status,
        onSelect: () => updateChapter(c.id, { status }),
      })),
      { kind: 'separator' },
      { kind: 'heading', label: 'Mood' },
      ...MOOD_OPTIONS.map((m) => ({
        label: m.label,
        checked: (c.mood ?? NO_MOOD) === m.value,
        onSelect: () => updateChapter(c.id, { mood: moodFromOption(m.value) }),
      })),
      { kind: 'separator' },
      {
        label: 'Take snapshot…',
        onSelect: async () => {
          const label = await askText({ title: 'Take snapshot', label: 'Label', placeholder: 'e.g. Before the big rewrite', confirmLabel: 'Take snapshot' })
          if (label) await useSnapshotStore.getState().take(c.id, label)
        },
      },
      { label: 'Snapshots…', onSelect: () => useSnapshotStore.getState().openPanel(c.id) },
      { kind: 'separator' },
      { label: 'Move up', disabled: index === 0, onSelect: () => moveChapter(c.id, index - 1) },
      { label: 'Move down', disabled: index === project.chapterOrder.length - 1, onSelect: () => moveChapter(c.id, index + 1) },
      { kind: 'separator' },
      {
        label: 'Delete chapter…',
        danger: true,
        onSelect: async () => {
          const ok = await askDelete({
            title: 'Delete chapter?',
            message: `"${c.title}" and its ${c.wordCount.toLocaleString()} words will be removed from the project.`,
            confirmLabel: 'Delete',
            danger: true,
          })
          if (ok) deleteChapter(c.id)
        },
      },
    ])
  }

  const startId = project.chapterOrder.includes(activeId ?? '') ? activeId : project.chapterOrder[0]
  const total = project.chapterOrder.reduce((n, id) => n + (project.chapters[id]?.wordCount ?? 0), 0)

  return (
    <nav className="binder" aria-label="Chapters" data-area="binder">
      <div className="binder-head binder-head--project">
        <span className="binder-project" data-tip={project.title}>
          {project.title}
          <SaveDot />
        </span>
        <button className="icon-btn" data-tip="New chapter" aria-label="New chapter" onClick={() => openChapter(addChapter())}>
          <Icon name="plus" size={16} />
        </button>
      </div>
      {project.series && <SeriesLine />}
      <MarkdownChangedLine />
      <ol className="binder-list">
        {project.chapterOrder.map((id, index) => {
          const c = project.chapters[id]
          const isActive = view === 'write' && id === activeId
          return (
            <li
              key={id}
              data-id={id}
              draggable
              onDragStart={() => setDragId(id)}
              onDragOver={(e) => { e.preventDefault(); setDropIndex(index) }}
              onDrop={() => { if (dragId) useProjectStore.getState().moveChapterBefore(dragId, index); setDragId(null); setDropIndex(null) }}
              onDragEnd={() => { setDragId(null); setDropIndex(null) }}
              className={[
                'binder-item',
                isActive && 'binder-item--active',
                dropIndex === index && dragId !== id && 'binder-item--drop',
              ].filter(Boolean).join(' ')}
              data-tip={c.synopsis || undefined}
              onContextMenu={(e) => chapterMenu(e, c, index)}
            >
              {/* The row is the control (a list item can't be one): Tab reaches it, Enter or Space opens it,
                  Alt+Shift+Up/Down moves it (Alt+Up/Down alone is the previous and next chapter), and the context menu key shows the rest. */}
              <div
                className="binder-row"
                role="button"
                tabIndex={0}
                aria-label={chapterName(c, index)}
                aria-current={isActive ? 'page' : undefined}
                // F6 lands on the open chapter (or the first).
                data-area-start={id === startId || undefined}
                onClick={() => openChapter(id)}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
                    e.preventDefault()
                    openChapter(id)
                  } else if (e.altKey && e.shiftKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
                    e.preventDefault()
                    const to = index + (e.key === 'ArrowUp' ? -1 : 1)
                    if (to < 0 || to >= project.chapterOrder.length) return
                    moveChapter(id, to)
                    // The row is drawn again in its new place: keep it focused.
                    requestAnimationFrame(() => document.querySelector<HTMLElement>(`.binder-item[data-id="${id}"] .binder-row`)?.focus())
                  }
                }}
              >
                <span className={`status-dot status-dot--${c.status}`} aria-hidden />
                <span className="binder-title">{c.title.trim() || 'Untitled chapter'}</span>
                <span className="binder-count">{c.wordCount.toLocaleString()}</span>
              </div>
            </li>
          )
        })}
      </ol>
      {project.chapterOrder.length === 0 && (
        <div className="binder-empty">
          <EmptyState compact title="No chapters yet" action={{ label: 'Add a chapter', onClick: () => openChapter(addChapter()) }}>
            They're listed here in reading order.
          </EmptyState>
        </div>
      )}
      <BinderFoot total={total} />
    </nav>
  )
}

const SAVE_LABEL: Record<SaveState, string> = {
  unsaved: 'Not saved yet: use File, Save as… to pick a folder',
  dirty: 'Unsaved changes (saving shortly)',
  saving: 'Saving…',
  saved: 'Saved',
  error: 'Save failed',
}

/** The project's save state as a small dot by its name; hover for the words. */
function SaveDot() {
  const state = useProjectStore((s) => s.saveState)
  const error = useProjectStore((s) => s.saveError)
  return <span className={`save-dot save-dot--${state}`} role="status" aria-label={SAVE_LABEL[state]} data-tip={error ?? SAVE_LABEL[state]} />
}

/** Word totals and today's progress; opens the stats dialog. */
/** "Book 2 of The Lantern Cycle", under the book's name: opens the series' books. */
function SeriesLine() {
  const bookId = useProjectStore((s) => s.project.id)
  const series = useProjectStore((s) => s.project.series)
  if (!series) return null
  const at = series.books.findIndex((b) => b.id === bookId)
  return (
    <button className="binder-series" onClick={useSeriesStore.getState().show} data-tip="The series' books: open another, add one, put them in order">
      {at === -1 ? series.title : `Book ${at + 1} of ${series.title}`}
    </button>
  )
}

function BinderFoot({ total }: { total: number }) {
  const today = useProjectStore((s) => s.project.writingLog?.[localDay()] ?? 0)
  const daily = useProjectStore((s) => s.project.goals?.dailyWords)
  const fraction = daily ? Math.max(0, Math.min(1, today / daily)) : 0
  return (
    <button
      className="binder-foot"
      onClick={() => useStatsStore.getState().setDialogOpen(true)}
      data-tip="Writing stats & goals"
      aria-label={`Writing stats and goals: ${total.toLocaleString()} words in all, ${today.toLocaleString()}${daily ? ` of ${daily.toLocaleString()}` : ''} today`}
    >
      <span>{total.toLocaleString()} words</span>
      <span>{today.toLocaleString()}{daily ? ` / ${daily.toLocaleString()}` : ''} today</span>
      {daily ? (
        <span className="binder-goal" aria-hidden>
          <span className={fraction >= 1 ? 'binder-goal-fill binder-goal-fill--done' : 'binder-goal-fill'} style={{ width: `${fraction * 100}%` }} />
        </span>
      ) : null}
    </button>
  )
}
