import { memo, useCallback, useRef, type CSSProperties, type KeyboardEvent } from 'react'
import type { Chapter, Id, Part, PlotThread } from '@/domain/types'
import { bookSections, partName } from '@/features/parts/parts'
import { usePartsStore } from '@/features/parts/partsStore'
import { PovButton } from '@/features/pov/PovButton'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { chapterScenes } from '@/features/scenes/scenes'
import { changeThreads, newThread, threadColor, threadMenu } from '@/features/threads/threadActions'
import { chapterHasThread, setPlotNote, threadList, threadsOf, toggleThread } from '@/features/threads/threads'
import { EmptyState, Icon, openContextMenu, openMenuBelow } from '@/ui'
import { leaveBy, stepTo } from './moveInGrid'
// The chapter's synopsis and the notes are the outline's bare fields.
import '@/features/outline/outline.css'
import './plotGrid.css'

/**
 * The plot grid, for planning: chapters down (under their parts), plot
 * threads across, and a note in each cell for what happens to that thread
 * there. The threads are the ones tagged on chapters and scenes: writing in a
 * cell tags its chapter, and a tag made anywhere else colors its cell here.
 */
export function PlotGridView() {
  const project = useProjectStore((s) => s.project)
  const folded = usePartsStore((s) => s.folded)
  const grid = useRef<HTMLDivElement>(null)
  const threads = threadList(project)
  const chapters = project.chapterOrder.flatMap((id) => project.chapters[id] ?? [])

  /** Arrow keys at a note's edge go on to the next cell that way. */
  const onKeyDown = useCallback((e: KeyboardEvent<HTMLTextAreaElement>) => {
    const field = e.currentTarget
    if (e.key === 'Escape') return field.blur()
    if (e.shiftKey || e.ctrlKey || e.altKey || e.metaKey || e.nativeEvent.isComposing) return
    const by = leaveBy(e.key, field.selectionStart, field.selectionEnd, field.value.length)
    if (!by || !grid.current) return
    const rows = [...grid.current.querySelectorAll('.plot-row--chapter')].map((row) => [...row.querySelectorAll<HTMLTextAreaElement>('.plot-note')])
    const row = rows.findIndex((r) => r.includes(field))
    const to = stepTo({ row, column: rows[row]?.indexOf(field) ?? 0 }, by, rows.length, rows[0]?.length ?? 0)
    if (!to) return
    e.preventDefault()
    const next = rows[to.row][to.column]
    next.focus()
    // Carry on the way they were going: in at the start going down or right, at the end going back.
    const caret = by.row + by.column > 0 ? 0 : next.value.length
    next.setSelectionRange(caret, caret)
  }, [])

  if (chapters.length === 0) {
    return (
      <div className="plot-grid">
        <EmptyState title="No chapters yet" action={{ label: 'Add the first chapter', onClick: () => useProjectStore.getState().addChapter() }}>
          The plot grid lists your chapters down the side and your plot threads across the top, with room to plan each one.
        </EmptyState>
      </div>
    )
  }
  if (threads.length === 0) {
    return (
      <div className="plot-grid">
        <EmptyState title="No plot threads yet" action={{ label: 'New plot thread', onClick: () => void newThread() }}>
          A thread is a storyline: a mystery, a romance, a feud. Each gets a column here, so you can plan what happens to it chapter by chapter.
        </EmptyState>
      </div>
    )
  }

  const numbers = new Map(chapters.map((c, i) => [c.id, i + 1]))
  return (
    <div className="plot-grid">
      <div className="plot-table" ref={grid} role="table" aria-label="Plot grid" style={{ '--threads': threads.length } as CSSProperties}>
        <div className="plot-row plot-row--head" role="row">
          <span role="columnheader" className="plot-head-cell plot-corner">Chapter</span>
          {threads.map((t) => (
            <ThreadHead key={t.id} thread={t} chapters={chapters.filter((c) => chapterHasThread(c, t.id)).length} />
          ))}
          <span role="columnheader" className="plot-head-cell">
            <button className="plot-add" onClick={() => void newThread()}>+ Thread</button>
          </span>
        </div>
        {bookSections(project).map(({ part, chapterIds }) => (
          <div key={part?.id ?? 'loose'} role="rowgroup">
            {part && <PartRow part={part} folded={folded.has(part.id)} />}
            {!(part && folded.has(part.id)) &&
              chapterIds
                .flatMap((id) => project.chapters[id] ?? [])
                .map((c) => <ChapterRow key={c.id} chapter={c} number={numbers.get(c.id) ?? 0} threads={project.threads} onKeyDown={onKeyDown} />)}
          </div>
        ))}
        <div className="plot-foot">
          <button className="plot-add" onClick={() => useProjectStore.getState().addChapter()}>+ Add chapter</button>
        </div>
      </div>
    </div>
  )
}

/** A thread's column: its name in its color. Click (or right-click) to rename, recolor, move or delete it. */
function ThreadHead({ thread, chapters }: { thread: PlotThread; chapters: number }) {
  return (
    <span role="columnheader" className="plot-head-cell" style={{ '--thread': threadColor(thread) } as CSSProperties}>
      <button
        className="plot-thread"
        aria-haspopup="menu"
        aria-label={`${thread.name}, in ${chapters} ${chapters === 1 ? 'chapter' : 'chapters'}`}
        data-tip={`In ${chapters} ${chapters === 1 ? 'chapter' : 'chapters'}. Click to rename, recolor or move it.`}
        onClick={(e) => openMenuBelow(e.currentTarget, threadMenu(thread))}
        onContextMenu={(e) => openContextMenu(e, threadMenu(thread))}
      >
        <span className="plot-thread-name">{thread.name}</span>
        <Icon name="chevronDown" size={13} />
      </button>
    </span>
  )
}

/** A part's heading across the grid; folding it here folds it in the binder and outline too. */
function PartRow({ part, folded }: { part: Part; folded: boolean }) {
  return (
    <div role="row" className="plot-row plot-row--part">
      <span role="rowheader" className="plot-part-name">
        <button aria-expanded={!folded} onClick={() => usePartsStore.getState().toggle(part.id)}>
          <Icon name={folded ? 'chevronRight' : 'chevronDown'} size={14} />
          <span>{partName(part)}</span>
        </button>
      </span>
    </div>
  )
}

interface ChapterRowProps {
  chapter: Chapter
  number: number
  threads: Record<Id, PlotThread> | undefined
  onKeyDown: (e: KeyboardEvent<HTMLTextAreaElement>) => void
}

/** A chapter's row: what it is, then a cell for each thread. Drawn again only when the chapter or the threads change. */
const ChapterRow = memo(function ChapterRow({ chapter, number, threads, onKeyDown }: ChapterRowProps) {
  const title = chapter.title.trim() || 'Untitled'
  return (
    <div role="row" className="plot-row plot-row--chapter">
      <div role="rowheader" className="plot-chapter">
        <button className="plot-chapter-title" onClick={() => useWorkspaceStore.getState().openChapter(chapter.id)} data-tip="Open in the writing view">
          <span className="plot-number">{number}</span> {title}
        </button>
        <textarea
          className="outline-synopsis"
          rows={1}
          value={chapter.synopsis}
          placeholder="Synopsis"
          aria-label={`Synopsis of ${title}`}
          onChange={(e) => useProjectStore.getState().updateChapter(chapter.id, { synopsis: e.target.value })}
        />
        <PovButton chapterId={chapter.id} compact />
      </div>
      {threadList({ threads }).map((t) => (
        <PlotCell key={t.id} chapter={chapter} title={title} thread={t} onKeyDown={onKeyDown} />
      ))}
      <span role="cell" />
    </div>
  )
})

/**
 * What's planned for one thread in one chapter. The cell is in the thread's
 * color where the thread runs; its dot tags the whole chapter or takes that
 * tag off, leaving the note. Scenes tagged on their own are listed under it.
 */
function PlotCell({ chapter, title, thread, onKeyDown }: { chapter: Chapter; title: string; thread: PlotThread; onKeyDown: ChapterRowProps['onKeyDown'] }) {
  const whole = !!chapter.threads?.includes(thread.id)
  const scenes = chapter.sceneThreads ? chapterScenes(chapter).filter((s) => threadsOf(chapter, s.key).includes(thread.id)).map((s) => s.number) : []
  const write = (text: string) =>
    useProjectStore.getState().change((p) => setPlotNote(p, chapter.id, thread.id, text), { label: 'edit the plot grid', key: `plot:${chapter.id}:${thread.id}` })
  return (
    <div role="cell" className={whole || scenes.length ? 'plot-cell plot-cell--on' : 'plot-cell'} style={{ '--thread': threadColor(thread) } as CSSProperties}>
      <textarea
        className="outline-synopsis plot-note"
        rows={1}
        value={chapter.plotNotes?.[thread.id] ?? ''}
        aria-label={`${thread.name} in ${title}`}
        onChange={(e) => write(e.target.value)}
        onKeyDown={onKeyDown}
      />
      {scenes.length > 0 && <span className="plot-scenes">{scenes.length === 1 ? 'Scene' : 'Scenes'} {scenes.join(', ')}</span>}
      <button
        className="plot-tag"
        aria-pressed={whole}
        aria-label={`${thread.name} runs through ${title}`}
        data-tip={whole ? 'Take the thread off this chapter' : 'Tag the chapter with this thread'}
        onClick={() => changeThreads((p) => toggleThread(p, chapter.id, thread.id), whole ? 'untag a plot thread' : 'tag a plot thread')}
      />
    </div>
  )
}
