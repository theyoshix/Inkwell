import { Fragment, type MouseEvent } from 'react'
import { chapterName, moodFromOption, MOOD_OPTIONS, NO_MOOD } from '@/domain/chapterStatus'
import type { Chapter, ChapterStatus, Id, Part } from '@/domain/types'
import { showChapter, useLayoutStore } from '@/features/layout/layoutStore'
import { useChapterDrag } from '@/features/parts/chapterDrag'
import { askNewPart, askStartPart, moveChapterStep, movePartStep, partMenu } from '@/features/parts/partActions'
import { bookSections, partName, stepChapter } from '@/features/parts/parts'
import { usePartsStore } from '@/features/parts/partsStore'
import { povMenu } from '@/features/pov/povActions'
import { useProjectStore, type SaveState } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { useSeriesStore } from '@/features/series/seriesStore'
import { MarkdownChangedLine } from '@/features/markdownSync/MarkdownSyncDialog'
import { useSnapshotStore } from '@/features/snapshots/snapshotStore'
import { localDay } from '@/features/stats/stats'
import { useStatsStore } from '@/features/stats/statsStore'
import { askDelete, askText, EmptyState, Icon, openContextMenu } from '@/ui'
import './binder.css'

/** Chapter list, under its parts if the book has any: click to open, drag to reorder, right-click to add. */
export function Binder() {
  const project = useProjectStore((s) => s.project)
  const addChapter = useProjectStore((s) => s.addChapter)
  const view = useWorkspaceStore((s) => s.view)
  const writing = useWorkspaceStore((s) => s.activeChapterId)
  const laidOut = useLayoutStore((s) => s.chapter)
  const activeId = view === 'layout' ? laidOut : writing
  /** Whether a chapter is the one on the page, written or laid out. */
  const isOpen = (id: Id) => id === activeId && (view === 'write' || view === 'layout')
  const openChapter = useWorkspaceStore((s) => s.openChapter)
  const folded = usePartsStore((s) => s.folded)
  const drag = useChapterDrag()

  const chapterMenu = (e: MouseEvent, c: Chapter) => {
    const { updateChapter, deleteChapter } = useProjectStore.getState()
    const statuses: ChapterStatus[] = ['draft', 'revising', 'done']
    openContextMenu(e, [
      { label: 'Open', onSelect: () => showChapter(c.id) },
      ...(view === 'layout' ? [{ label: 'Write', onSelect: () => openChapter(c.id) }] : []),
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
      { label: 'Point of view…', onSelect: () => openContextMenu(e, povMenu(c.id)) },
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
      { label: 'Move up', disabled: !stepChapter(project, c.id, -1), onSelect: () => moveChapterStep(c.id, -1) },
      { label: 'Move down', disabled: !stepChapter(project, c.id, 1), onSelect: () => moveChapterStep(c.id, 1) },
      { label: 'Start a part here…', onSelect: () => void askStartPart(c.id) },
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

  /** A right-click where there's no chapter or part adds one, like the +. */
  const addMenu = (e: MouseEvent) =>
    openContextMenu(e, [
      { label: 'New chapter', onSelect: () => openChapter(addChapter()) },
      { label: 'New part…', onSelect: () => void askNewPart() },
    ])

  const startId = project.chapterOrder.includes(activeId ?? '') ? activeId : project.chapterOrder[0]
  const numbers = new Map(project.chapterOrder.map((id, i) => [id, i + 1]))
  const total = project.chapterOrder.reduce((n, id) => n + (project.chapters[id]?.wordCount ?? 0), 0)

  const chapterRow = (id: Id) => {
    const c = project.chapters[id]
    const isActive = isOpen(id)
    const side = drag.sideOn(id)
    return (
      <li
        key={id}
        data-id={id}
        draggable
        onDragStart={() => drag.start(id)}
        {...drag.chapterRow(id)}
        onDragEnd={drag.end}
        className={['binder-item', isActive && 'binder-item--active', side && `binder-item--drop-${side}`].filter(Boolean).join(' ')}
        data-tip={c.synopsis || undefined}
        onContextMenu={(e) => chapterMenu(e, c)}
      >
        {/* The row is the control (a list item can't be one): Tab reaches it, Enter or Space opens it,
            Alt+Shift+Up/Down moves it (Alt+Up/Down alone is the previous and next chapter), and the context menu key shows the rest. */}
        <div
          className="binder-row"
          role="button"
          tabIndex={0}
          aria-label={chapterName(c, numbers.get(id)! - 1)}
          aria-current={isActive ? 'page' : undefined}
          // F6 lands on the open chapter (or the first).
          data-area-start={id === startId || undefined}
          onClick={() => showChapter(id)}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
              e.preventDefault()
              showChapter(id)
            } else if (e.altKey && e.shiftKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
              e.preventDefault()
              moveChapterStep(id, e.key === 'ArrowUp' ? -1 : 1)
              keepFocus(id)
            }
          }}
        >
          <span className={`status-dot status-dot--${c.status}`} aria-hidden />
          <span className="binder-number">{numbers.get(id)}</span>
          <span className="binder-title">{c.title.trim() || 'Untitled chapter'}</span>
          <span className="binder-count">{c.wordCount.toLocaleString()}</span>
        </div>
      </li>
    )
  }

  return (
    <nav className="binder" aria-label="Chapters" data-area="binder" onContextMenu={addMenu}>
      <div className="binder-head binder-head--project">
        <span className="binder-project" data-tip={project.title}>
          <span className="binder-project-name">{project.title}</span>
          <SaveDot />
        </span>
        <button className="icon-btn" data-tip="New chapter" aria-label="New chapter" onClick={() => openChapter(addChapter())}>
          <Icon name="plus" size={16} />
        </button>
      </div>
      {project.series && <SeriesLine />}
      <MarkdownChangedLine />
      <ol className="binder-list">
        {bookSections(project).map(({ part, chapterIds }) => {
          const isFolded = !!part && folded.has(part.id)
          // The open chapter stays in sight in a folded part.
          const shown = isFolded ? chapterIds.filter(isOpen) : chapterIds
          return (
            <Fragment key={part?.id ?? 'loose'}>
              {part && <PartRow part={part} chapterIds={chapterIds} folded={isFolded} drag={drag} />}
              {shown.map(chapterRow)}
            </Fragment>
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

/** A moved row is drawn again in its new place: keep it focused. */
const keepFocus = (id: Id) => requestAnimationFrame(() => document.querySelector<HTMLElement>(`.binder-item[data-id="${id}"] .binder-row`)?.focus())

/** A part's heading: click to fold it, right-click for the rest. Chapters can be dropped on it. */
function PartRow({ part, chapterIds, folded, drag }: { part: Part; chapterIds: Id[]; folded: boolean; drag: ReturnType<typeof useChapterDrag> }) {
  const words = useProjectStore((s) => chapterIds.reduce((n, id) => n + (s.project.chapters[id]?.wordCount ?? 0), 0))
  const toggle = () => usePartsStore.getState().toggle(part.id)
  return (
    <li
      className={drag.sideOn(part.id) ? 'binder-item binder-item--part binder-item--drop-after' : 'binder-item binder-item--part'}
      data-id={part.id}
      {...drag.partRow(part.id)}
      onContextMenu={(e) => openContextMenu(e, partMenu(part))}
    >
      <div
        className="binder-row"
        role="button"
        tabIndex={0}
        aria-expanded={!folded}
        aria-label={`${partName(part)}, ${chapterIds.length} ${chapterIds.length === 1 ? 'chapter' : 'chapters'}, ${words.toLocaleString()} words`}
        onClick={toggle}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
            e.preventDefault()
            toggle()
          } else if (e.altKey && e.shiftKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
            e.preventDefault()
            movePartStep(part.id, e.key === 'ArrowUp' ? -1 : 1)
            keepFocus(part.id)
          }
        }}
      >
        <Icon name={folded ? 'chevronRight' : 'chevronDown'} size={14} />
        <span className="binder-title">{partName(part)}</span>
        <span className="binder-count">{words.toLocaleString()}</span>
      </div>
    </li>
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
