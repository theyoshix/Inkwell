import { useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { CHAPTER_STATUSES, moodFromOption, MOOD_OPTIONS, NO_MOOD, parseWordTarget } from '@/domain/chapterStatus'
import type { Chapter } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { openScene } from '@/features/scenes/openScene'
import { chapterScenes, withSummary } from '@/features/scenes/scenes'
import { BeatTags, StructurePanel } from '@/features/structure/StructurePanel'
import { ThreadChips } from '@/features/threads/ThreadChips'
import { EmptyState, Select } from '@/ui'
import './outline.css'

const fmt = (n: number) => n.toLocaleString()

/**
 * The outline: every chapter as an editable row (title, synopsis, status,
 * words against a target), its scenes folded under it. Drag a row's handle to
 * reorder. A structure (Story menu) shows beside it when turned on. Edits go
 * straight to the project, like the binder and the writing view.
 */
export function OutlineView() {
  const project = useProjectStore((s) => s.project)
  const addChapter = useProjectStore((s) => s.addChapter)
  const moveChapterBefore = useProjectStore((s) => s.moveChapterBefore)
  const [dragId, setDragId] = useState<string | null>(null)
  const [dropIndex, setDropIndex] = useState<number | null>(null)

  const chapters = project.chapterOrder.map((id) => project.chapters[id]).filter(Boolean)
  const words = chapters.reduce((n, c) => n + c.wordCount, 0)
  const withTargets = chapters.filter((c) => c.target)
  const targetTotal = withTargets.reduce((n, c) => n + (c.target ?? 0), 0)

  const endDrag = () => {
    setDragId(null)
    setDropIndex(null)
  }

  if (chapters.length === 0) {
    return (
      <div className="outline">
        <EmptyState title="No chapters yet" action={{ label: 'Add the first chapter', onClick: () => addChapter() }}>
          The outline lists every chapter with its synopsis, status and words against a target.
        </EmptyState>
      </div>
    )
  }

  return (
    <div className={project.structure?.template ? 'outline outline--structure' : 'outline'}>
      <div className="outline-body">
        <div className="outline-table" role="table" aria-label="Chapter outline">
        <div className="outline-row outline-row--head" role="row">
          <span role="columnheader" className="oc-handle" aria-label="Reorder" />
          <span role="columnheader" className="oc-index">#</span>
          <span role="columnheader" className="oc-text">Chapter</span>
          <span role="columnheader" className="oc-status">Status</span>
          <span role="columnheader" className="oc-words outline-num">Words</span>
          <span role="columnheader" className="oc-target outline-num">Target</span>
          <span role="columnheader" className="oc-open" aria-label="Open" />
        </div>

        {chapters.map((c, index) => (
          <div
            key={c.id}
            role="row"
            className={[
              'outline-row',
              dragId === c.id && 'outline-row--dragging',
              dropIndex === index && dragId !== c.id && 'outline-row--drop',
            ].filter(Boolean).join(' ')}
            onDragOver={(e) => {
              if (!dragId) return
              e.preventDefault()
              setDropIndex(index)
            }}
            onDrop={() => {
              if (dragId) moveChapterBefore(dragId, index)
              endDrag()
            }}
          >
            <span
              className="oc-handle outline-handle"
              role="cell"
              draggable
              onDragStart={(e) => {
                e.dataTransfer.effectAllowed = 'move'
                setDragId(c.id)
              }}
              onDragEnd={endDrag}
              data-tip="Drag to reorder"
              aria-label={`Move ${c.title}`}
            >
              ⋮⋮
            </span>
            <span role="cell" className="oc-index outline-index">{index + 1}</span>
            <OutlineText chapter={c} />
            <span role="cell" className="oc-status">
              <span className="outline-status">
                <span className={`status-dot status-dot--${c.status}`} aria-hidden />
                <Select
                  value={c.status}
                  options={CHAPTER_STATUSES}
                  onChange={(status) => useProjectStore.getState().updateChapter(c.id, { status })}
                  ariaLabel={`Status of ${c.title}`}
                />
              </span>
              <Select
                className={c.mood ? 'outline-mood' : 'outline-mood select--empty'}
                value={c.mood ?? NO_MOOD}
                options={MOOD_OPTIONS}
                onChange={(v) => useProjectStore.getState().updateChapter(c.id, { mood: moodFromOption(v) })}
                ariaLabel={`Mood of ${c.title}`}
              />
            </span>
            <span role="cell" className="oc-words outline-num">
              {fmt(c.wordCount)}
              {c.target ? <Progress value={c.wordCount} of={c.target} /> : null}
            </span>
            <TargetCell key={`${c.id}:${c.target ?? ''}`} chapter={c} />
            <span role="cell" className="oc-open">
              <button className="icon-btn" onClick={() => useWorkspaceStore.getState().openChapter(c.id)} data-tip="Write" aria-label={`Write ${c.title}`}>
                →
              </button>
            </span>
          </div>
        ))}

        <div className="outline-row outline-row--foot" role="row">
          <span role="cell" className="oc-handle" />
          <span role="cell" className="oc-index" />
          <span role="cell" className="oc-text">
            <button onClick={() => addChapter()}>+ Add chapter</button>
          </span>
          <span role="cell" className="oc-status muted">{chapters.length} {chapters.length === 1 ? 'chapter' : 'chapters'}</span>
          <span role="cell" className="oc-words outline-num">{fmt(words)}</span>
          <span role="cell" className="oc-target outline-num muted" data-tip={withTargets.length < chapters.length ? `${withTargets.length} of ${chapters.length} chapters have a target` : undefined}>
            {targetTotal ? fmt(targetTotal) : ''}
          </span>
          <span role="cell" className="oc-open" />
        </div>
        </div>
        <StructurePanel />
      </div>
    </div>
  )
}

/** Title and synopsis, edited in place. The synopsis grows with its text. */
function OutlineText({ chapter }: { chapter: Chapter }) {
  const update = useProjectStore((s) => s.updateChapter)
  return (
    <span role="cell" className="oc-text outline-text">
      <input
        className="outline-title"
        value={chapter.title}
        onChange={(e) => update(chapter.id, { title: e.target.value })}
        aria-label="Chapter title"
      />
      <textarea
        className="outline-synopsis"
        rows={1}
        value={chapter.synopsis}
        placeholder="Synopsis: what happens, and why it matters"
        onChange={(e) => update(chapter.id, { synopsis: e.target.value })}
        aria-label={`Synopsis of ${chapter.title}`}
      />
      <span className="outline-threads">
        <ThreadChips chapterId={chapter.id} compact />
      </span>
      <BeatTags chapterId={chapter.id} />
      <SceneList chapter={chapter} />
    </span>
  )
}

/**
 * A chapter's scenes, under its synopsis, once it has more than one: folded
 * to "3 scenes" until opened, then each with its summary (edited in place),
 * its words, and a way to write it.
 */
function SceneList({ chapter }: { chapter: Chapter }) {
  const [open, setOpen] = useState(false)
  const scenes = useMemo(() => chapterScenes(chapter), [chapter])
  if (scenes.length < 2) return null
  const save = (key: string, text: string) => {
    const now = useProjectStore.getState().project.chapters[chapter.id]
    if (now) useProjectStore.getState().updateChapter(chapter.id, { sceneSummaries: withSummary(now.sceneSummaries, key, text) })
  }
  return (
    <div className="outline-scenes">
      <button className="outline-scenes-toggle" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span aria-hidden>{open ? '▾' : '▸'}</span> {scenes.length} scenes
      </button>
      {open && (
        <ol className="outline-scene-list" aria-label={`Scenes in ${chapter.title}`}>
          {scenes.map((sc) => (
            <li key={sc.key} className="outline-scene">
              <span className="outline-scene-number">{sc.number}</span>
              <input
                className="outline-scene-summary"
                value={sc.summary}
                placeholder="What happens in this scene"
                onChange={(e) => save(sc.key, e.target.value)}
                aria-label={`Summary of scene ${sc.number}`}
              />
              <ThreadChips chapterId={chapter.id} sceneKey={sc.key} compact />
              <span className="outline-scene-words muted">{fmt(sc.words)}</span>
              <button className="icon-btn" onClick={() => void openScene(chapter.id, sc.key)} data-tip="Write this scene" aria-label={`Write scene ${sc.number}`}>
                →
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

/** Word target: typed freely ("3,000", "2.5k"), saved on Enter or when leaving the field. */
function TargetCell({ chapter }: { chapter: Chapter }) {
  const saved = chapter.target ? fmt(chapter.target) : ''
  const [text, setText] = useState(saved)
  // Set by Esc so the blur that follows reverts instead of saving. (The blur's
  // commit would otherwise still see the typed text: setText hasn't rendered yet.)
  const cancelled = useRef(false)
  const commit = () => {
    if (cancelled.current) {
      cancelled.current = false
      setText(saved)
      return
    }
    const target = parseWordTarget(text)
    if (target !== chapter.target) useProjectStore.getState().updateChapter(chapter.id, { target })
    setText(target ? fmt(target) : '')
  }
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') e.currentTarget.blur()
    if (e.key === 'Escape') {
      cancelled.current = true
      e.currentTarget.blur()
    }
  }
  return (
    <span role="cell" className="oc-target outline-num">
      <input
        className="outline-target"
        value={text}
        inputMode="numeric"
        placeholder="—"
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={onKeyDown}
        aria-label={`Word target for ${chapter.title}`}
        data-tip="Planned length, e.g. 3000 or 2.5k"
      />
    </span>
  )
}

/** A thin bar under the word count; turns the "ok" color at 100%. */
function Progress({ value, of }: { value: number; of: number }) {
  const f = Math.max(0, Math.min(1, value / of))
  return (
    <span className="outline-progress" role="meter" aria-valuemin={0} aria-valuemax={of} aria-valuenow={value} aria-label="Progress toward target">
      <span className={f >= 1 ? 'outline-progress-fill outline-progress-fill--done' : 'outline-progress-fill'} style={{ width: `${f * 100}%` }} />
    </span>
  )
}
