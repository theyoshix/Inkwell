import { Fragment, useMemo, useState, type KeyboardEvent } from 'react'
import type { CodexKind } from '@/domain/types'
import { useFindBarStore } from '@/features/editor/find/findBarStore'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { mentionCount } from '@/lib/text/mentions'
import { docToText } from '@/lib/text/words'
import { EmptyState, Select } from '@/ui'
import { buildTimeline, dayLabel, parseStoryDay, type LaneFilter, type TimelineColumn, type TimelineLane } from './timeline'
import './timeline.css'

const LANE_FILTERS: { value: LaneFilter; label: string }[] = [
  { value: 'character', label: 'Characters' },
  { value: 'location', label: 'Locations' },
  { value: 'item', label: 'Items' },
  { value: 'faction', label: 'Factions' },
  { value: 'lore', label: 'Lore' },
  { value: 'all', label: 'Everything' },
]

const KIND_LABEL: Record<CodexKind, string> = { character: 'characters', location: 'locations', item: 'items', faction: 'factions', lore: 'lore entries' }

const plural = (n: number, word: string) => `${n.toLocaleString()} ${word}${n === 1 ? '' : 's'}`
const fmtGap = (n: number) => (Number.isInteger(n) ? n.toLocaleString() : String(Math.round(n * 100) / 100))

/**
 * Story-order view: chapters sorted by their story day (flashbacks flagged),
 * with a lane per codex entry showing which chapters mention it. Days and
 * time labels are edited on the cards.
 */
export function TimelineView() {
  const project = useProjectStore((s) => s.project)
  const [filter, setFilter] = useState<LaneFilter>('character')
  const timeline = useMemo(() => buildTimeline(project, filter), [project, filter])
  const { placed, unplaced, lanes, unmentioned } = timeline

  // Placed columns, then (if any) a divider and the unplaced ones.
  const columns: (TimelineColumn | 'divider')[] = [...placed, ...(unplaced.length ? ['divider' as const, ...unplaced] : [])]
  const template = `var(--tl-label-width) ${columns.map((c) => (c === 'divider' ? '24px' : 'var(--tl-col-width)')).join(' ')}`
  const filterLabel = filter === 'all' ? 'entries' : KIND_LABEL[filter]

  return (
    <div className="timeline">
      <div className="timeline-toolbar">
        <label className="timeline-filter">
          Lanes
          <Select value={filter} options={LANE_FILTERS} onChange={setFilter} ariaLabel="Lanes show" />
        </label>
        <span className="muted">
          {placed.length === 0
            ? 'Give chapters a story day to put them in story order. Any number works: 1, 2.5, −40.'
            : `${plural(placed.length, 'chapter')} in story order${unplaced.length ? `, ${unplaced.length} not placed yet` : ''}.`}
          {unmentioned > 0 && ` ${unmentioned} ${filterLabel} never mentioned.`}
        </span>
      </div>

      <div className="timeline-scroll">
        <div className="timeline-grid" style={{ gridTemplateColumns: template }}>
          <div className="timeline-corner" />
          {columns.map((c) =>
            c === 'divider' ? (
              <div key="divider-head" className="timeline-divider timeline-divider--head"><span>Not placed</span></div>
            ) : (
              <ChapterCard key={c.chapterId} column={c} />
            ),
          )}

          {lanes.map((lane) => (
            <Fragment key={lane.entryId}>
              <LaneLabel lane={lane} />
              {columns.map((c) =>
                c === 'divider' ? (
                  <div key="divider" className="timeline-divider" />
                ) : (
                  <LaneCell key={c.chapterId} lane={lane} column={c} />
                ),
              )}
            </Fragment>
          ))}
        </div>
        {lanes.length === 0 &&
          (project.chapterOrder.length === 0 ? (
            <EmptyState title="No chapters yet">The timeline puts your chapters in story order, with a lane for each character, place or thing in them.</EmptyState>
          ) : (
            <EmptyState
              title={`No ${filterLabel} in the chapters yet`}
              // Offer the other kinds only when one of them has lanes (worked out only while this one is empty).
              action={filter !== 'all' && buildTimeline(project, 'all').lanes.length > 0 ? { label: 'Show every kind', onClick: () => setFilter('all') } : undefined}
            >
              A lane appears for each codex entry once their name turns up in the prose.
            </EmptyState>
          ))}
      </div>
    </div>
  )
}

/**
 * A chapter's column head: order badges, title, and the editable day and time.
 * Both fields save together when focus leaves the card, so tabbing from Day to
 * When doesn't re-sort the columns (and move the card) mid-edit.
 */
function ChapterCard({ column: c }: { column: TimelineColumn }) {
  const update = useProjectStore((s) => s.updateChapter)
  const [day, setDay] = useState(c.storyDay === undefined ? '' : String(c.storyDay))
  const [time, setTime] = useState(c.storyTime ?? '')

  const commit = () => {
    const storyDay = parseStoryDay(day)
    const storyTime = time.trim() || undefined
    if (storyDay !== c.storyDay || storyTime !== c.storyTime) update(c.chapterId, { storyDay, storyTime })
    setDay(storyDay === undefined ? '' : String(storyDay))
  }
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') e.currentTarget.blur()
  }

  return (
    <div
      className={`timeline-card ${c.storyDay === undefined ? 'timeline-card--unplaced' : ''}`}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) commit()
      }}
    >
      <div className="timeline-card-badges">
        <span className="timeline-badge" data-tip={`Chapter ${c.number} in the manuscript`}>#{c.number}</span>
        {c.flashback && <span className="timeline-badge timeline-badge--flashback" data-tip="Told out of order: an earlier chapter happens later in the story">↺ earlier</span>}
        {c.gapBefore !== undefined && (
          <span className="timeline-gap" data-tip={`${fmtGap(c.gapBefore)} later than the chapter before it (in your story's units)`}>
            +{fmtGap(c.gapBefore)}
          </span>
        )}
      </div>
      <button className="timeline-card-title" onClick={() => useWorkspaceStore.getState().openChapter(c.chapterId)} data-tip="Open in the writing view">
        {c.title}
      </button>
      <div className="timeline-card-when">
        <input
          className="timeline-day"
          value={day}
          placeholder="Day"
          inputMode="decimal"
          onChange={(e) => setDay(e.target.value)}
          onKeyDown={onKey}
          aria-label={`Story day of ${c.title}`}
          data-tip={c.storyDay !== undefined ? dayLabel(c.storyDay) : 'Story day: any number, e.g. 1, 2.5, −40'}
        />
        <input
          className="timeline-time"
          value={time}
          placeholder="When"
          onChange={(e) => setTime(e.target.value)}
          onKeyDown={onKey}
          aria-label={`Time label of ${c.title}`}
          data-tip='Optional, e.g. "Dusk" or "Spring, year 412"'
        />
      </div>
    </div>
  )
}

/** The lane's name; opens the entry on the canvas. */
function LaneLabel({ lane }: { lane: TimelineLane }) {
  const open = () => {
    const ws = useWorkspaceStore.getState()
    ws.showCanvas()
    ws.focusCard(lane.entryId)
    ws.inspectEntry(lane.entryId)
  }
  return (
    <button className="timeline-lane-label" onClick={open} data-tip={`In ${plural(lane.chapterCount, 'chapter')}. Click to open on the canvas.`}>
      <span className={`timeline-kind timeline-kind--${lane.kind}`} aria-hidden />
      <span className="timeline-lane-name">{lane.name}</span>
    </button>
  )
}

/** A dot sized by mention count; click to open the chapter at the first mention. */
function LaneCell({ lane, column }: { lane: TimelineLane; column: TimelineColumn }) {
  const n = lane.mentions[column.chapterId]
  if (!n) return <div className="timeline-cell" />
  const size = Math.round(8 + Math.min(14, Math.sqrt(n) * 3))

  const open = () => {
    const { project } = useProjectStore.getState()
    const entry = project.codex[lane.entryId]
    const chapter = project.chapters[column.chapterId]
    if (!entry || !chapter) return
    // Search for the name (or alias) that actually appears, so the find bar lands on it.
    const text = docToText(chapter.content)
    const query = [entry.name, ...entry.aliases].find((name) => name.trim() && mentionCount([name], text) > 0) ?? entry.name
    useWorkspaceStore.getState().openChapter(chapter.id)
    useFindBarStore.getState().showMatch({ query: query.trim(), caseSensitive: false, wholeWord: true, chapterId: chapter.id, index: 0 })
  }

  return (
    <div className="timeline-cell timeline-cell--on">
      <button
        className={`timeline-dot timeline-kind--${lane.kind}`}
        style={{ width: size, height: size }}
        onClick={open}
        aria-label={`${lane.name}: ${plural(n, 'mention')} in ${column.title}`}
        data-tip={`${lane.name} · ${plural(n, 'mention')} in ${column.title}`}
      />
    </div>
  )
}
