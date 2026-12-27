import { kindInfo, kindPlural, kindsOf } from '@/domain/kinds'
import { Fragment, useMemo, useState, type CSSProperties, type KeyboardEvent } from 'react'
import type { Project } from '@/domain/types'
import { calendarOf, parseDayAsDate, storyDate } from '@/features/calendar/calendar'
import { useFindBarStore } from '@/features/editor/find/findBarStore'
import { useProjectStore } from '@/features/project/projectStore'
import { openScene } from '@/features/scenes/openScene'
import { chapterScenes } from '@/features/scenes/scenes'
import { threadColor } from '@/features/threads/threadActions'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { mentionCount } from '@/lib/text/mentions'
import { docToText } from '@/lib/text/words'
import { EmptyState, Select, usePrefsStore } from '@/ui'
import { buildTimeline, dayLabel, parseStoryDay, type LaneFilter, type TimelineColumn, type TimelineLane } from './timeline'
import './timeline.css'

/** What the lanes can show: each kind the book has (its own ones too), everything, or plot threads. */
function laneFilters(project: Project): { value: LaneFilter; label: string }[] {
  return [...kindsOf(project).map((k) => ({ value: k.id as LaneFilter, label: kindPlural(k) })), { value: 'all', label: 'Everything' }, { value: 'threads', label: 'Plot threads' }]
}

/** The filter's words in a sentence ("3 characters never mentioned", "No lore entries in the chapters yet"). */
function filterWords(project: Project, filter: LaneFilter): string {
  if (filter === 'all') return 'entries'
  if (filter === 'threads') return 'plot threads'
  if (filter === 'lore') return 'lore entries'
  return kindPlural(kindInfo(project, filter)).toLowerCase()
}

const plural = (n: number, word: string) => `${n.toLocaleString()} ${word}${n === 1 ? '' : 's'}`
const fmtGap = (n: number) => (Number.isInteger(n) ? n.toLocaleString() : String(Math.round(n * 100) / 100))

/**
 * Story-order view: chapters sorted by their story day (flashbacks flagged),
 * with a lane per codex entry showing which chapters mention it. Days and
 * time labels are edited on the cards. "Whole book" (preference
 * `timelineWhole`) narrows the columns to fit every chapter side by side.
 */
export function TimelineView() {
  const project = useProjectStore((s) => s.project)
  const whole = usePrefsStore((s) => s.timelineWhole)
  const [filter, setFilter] = useState<LaneFilter>('character')
  const timeline = useMemo(() => buildTimeline(project, filter), [project, filter])
  const { placed, unplaced, lanes, unmentioned } = timeline

  // Placed columns, then (if any) a divider and the unplaced ones.
  const columns: (TimelineColumn | 'divider')[] = [...placed, ...(unplaced.length ? ['divider' as const, ...unplaced] : [])]
  const template = `var(--tl-label-width) ${columns.map((c) => (c === 'divider' ? 'var(--tl-divider)' : 'var(--tl-col-width)')).join(' ')}`
  const filterLabel = filterWords(project, filter)

  return (
    <div className={whole ? 'timeline timeline--whole' : 'timeline'}>
      <div className="timeline-toolbar">
        <label className="timeline-filter">
          Lanes
          <Select value={filter} options={laneFilters(project)} onChange={setFilter} ariaLabel="Lanes show" />
        </label>
        <button
          className={whole ? 'timeline-whole toggle--on' : 'timeline-whole'}
          aria-pressed={whole}
          onClick={() => usePrefsStore.getState().set({ timelineWhole: !whole })}
          data-tip={whole ? 'Back to wide columns, with each chapter’s day and time' : 'Every chapter side by side, to see the shape of the story'}
        >
          Whole book
        </button>
        <span className="muted">
          {placed.length === 0
            ? 'Give chapters a story day to put them in story order. Any number works: 1, 2.5, −40.'
            : `${plural(placed.length, 'chapter')} in story order${unplaced.length ? `, ${unplaced.length} not placed yet` : ''}.`}
          {unmentioned > 0 && (filter === 'threads' ? ` ${unmentioned} ${unmentioned === 1 ? 'thread is' : 'threads are'} not on any chapter yet.` : ` ${unmentioned} ${filterLabel} never mentioned.`)}
        </span>
      </div>

      <div className="timeline-scroll">
        <div className="timeline-grid" style={{ gridTemplateColumns: template, ...(whole && { maxWidth: 150 + columns.length * 150 }) }}>
          <div className="timeline-corner" />
          {columns.map((c) =>
            c === 'divider' ? (
              <div key="divider-head" className="timeline-divider timeline-divider--head"><span>Not placed</span></div>
            ) : (
              whole ? <SlimCard key={c.chapterId} column={c} /> : <ChapterCard key={c.chapterId} column={c} />
            ),
          )}

          {lanes.map((lane) => {
            // A thread runs as a line from the first chapter it's in to the last.
            const on = columns.flatMap((c, i) => (c !== 'divider' && lane.mentions[c.chapterId] ? [i] : []))
            const [first, last] = [Math.min(...on), Math.max(...on)]
            return (
              <Fragment key={lane.entryId}>
                <LaneLabel lane={lane} />
                {columns.map((c, i) =>
                  c === 'divider' ? (
                    <div key="divider" className="timeline-divider" />
                  ) : (
                    <LaneCell key={c.chapterId} lane={lane} column={c} span={lane.kind === 'thread' && first < last && i >= first && i <= last ? (i === first ? 'start' : i === last ? 'end' : 'mid') : undefined} />
                  ),
                )}
              </Fragment>
            )
          })}
        </div>
        {lanes.length === 0 &&
          (filter === 'threads' && project.chapterOrder.length > 0 ? (
            <EmptyState title="No plot threads on chapters yet">
              Tag chapters or scenes with a thread (+ Thread, in the outline or a chapter's header) to see each one run through the book.
            </EmptyState>
          ) : project.chapterOrder.length === 0 ? (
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
 * When doesn't re-sort the columns (and move the card) mid-edit. With a
 * calendar the day reads as a date below, and a date can be typed for it.
 */
function ChapterCard({ column: c }: { column: TimelineColumn }) {
  const update = useProjectStore((s) => s.updateChapter)
  const date = useProjectStore((s) => storyDate(s.project, c.storyDay))
  const hasCalendar = useProjectStore((s) => !!calendarOf(s.project))
  const [day, setDay] = useState(c.storyDay === undefined ? '' : String(c.storyDay))
  const [time, setTime] = useState(c.storyTime ?? '')

  const commit = () => {
    const storyDay = parseStoryDay(day) ?? parseDayAsDate(useProjectStore.getState().project, day)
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
      <div className={`timeline-card-when ${hasCalendar ? 'timeline-card-when--dates' : ''}`}>
        <input
          className="timeline-day"
          value={day}
          placeholder="Day"
          inputMode="decimal"
          onChange={(e) => setDay(e.target.value)}
          onKeyDown={onKey}
          aria-label={`Story day of ${c.title}`}
          data-tip={c.storyDay !== undefined ? `${dayLabel(c.storyDay)}${hasCalendar ? '. A date works too: 12 and the month' : ''}` : `Story day: any number, e.g. 1, 2.5, −40${hasCalendar ? ', or a date' : ''}`}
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
      {date && <div className="timeline-date">{date}</div>}
    </div>
  )
}

/** A chapter's column head among the whole book: its number, and its title running down. */
function SlimCard({ column: c }: { column: TimelineColumn }) {
  const date = useProjectStore((s) => storyDate(s.project, c.storyDay))
  const when = [c.storyDay === undefined ? 'not placed yet' : (date ?? dayLabel(c.storyDay)), c.storyTime, c.flashback && 'told out of order'].filter(Boolean).join(', ')
  return (
    <button
      className={['timeline-card timeline-slim', c.storyDay === undefined && 'timeline-card--unplaced', c.flashback && 'timeline-slim--flashback'].filter(Boolean).join(' ')}
      onClick={() => useWorkspaceStore.getState().openChapter(c.chapterId)}
      aria-label={`Chapter ${c.number}: ${c.title}, ${when}`}
      data-tip={`${c.title} · ${when}`}
    >
      <span className="timeline-slim-number">{c.number}</span>
      <span className="timeline-card-title">{c.title}</span>
    </button>
  )
}

/** The lane's name; opens the entry on the canvas. A thread's is just its name, in its color. */
function LaneLabel({ lane }: { lane: TimelineLane }) {
  if (lane.kind === 'thread') {
    return (
      <div className="timeline-lane-label timeline-lane-label--thread" style={laneStyle(lane)} data-tip={`In ${plural(lane.chapterCount, 'chapter')}`}>
        <span className="timeline-kind timeline-kind--thread" aria-hidden />
        <span className="timeline-lane-name">{lane.name}</span>
      </div>
    )
  }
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

/** A thread lane's color, for its label, dots and line. */
const laneStyle = (lane: TimelineLane) => (lane.color ? ({ '--thread': threadColor({ color: lane.color }) } as CSSProperties) : undefined)

/**
 * A dot sized by mention count; click to open the chapter at the first
 * mention. On a thread's lane, the dot is the thread's color (opening the
 * chapter at its first tagged scene), with its line through `span`.
 */
function LaneCell({ lane, column, span }: { lane: TimelineLane; column: TimelineColumn; span?: 'start' | 'mid' | 'end' }) {
  const n = lane.mentions[column.chapterId]
  const spanClass = span ? ` timeline-cell--span timeline-cell--span-${span}` : ''
  if (!n) return <div className={`timeline-cell${spanClass}`} style={laneStyle(lane)} />
  const size = Math.round(8 + Math.min(14, Math.sqrt(n) * 3))
  const thread = lane.kind === 'thread'

  const open = () => {
    if (thread) {
      const { project } = useProjectStore.getState()
      const chapter = project.chapters[column.chapterId]
      const first = lane.scenes[column.chapterId]?.in[0]
      const scene = chapter && first ? chapterScenes(chapter)[first - 1] : undefined
      if (scene && !chapter.threads?.includes(lane.entryId)) void openScene(column.chapterId, scene.key)
      else useWorkspaceStore.getState().openChapter(column.chapterId)
      return
    }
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

  const scenes = lane.scenes[column.chapterId]
  const where = scenes ? ` (${scenes.in.length === 1 ? 'scene' : 'scenes'} ${scenes.in.join(', ')} of ${scenes.of})` : ''
  return (
    <div className={`timeline-cell timeline-cell--on${spanClass}`} style={laneStyle(lane)}>
      <button
        className={`timeline-dot timeline-kind--${lane.kind}`}
        style={{ width: size, height: size }}
        onClick={open}
        aria-label={thread ? `${lane.name} in ${column.title}${where}` : `${lane.name}: ${plural(n, 'mention')} in ${column.title}${where}`}
        data-tip={thread ? `${lane.name} · ${column.title}${where}${lane.notes?.[column.chapterId] ? `: ${lane.notes[column.chapterId]}` : ''}` : `${lane.name} · ${plural(n, 'mention')} in ${column.title}${where}`}
      />
      {scenes && (
        <span className="timeline-scenes" aria-hidden>
          {Array.from({ length: scenes.of }, (_, i) => (
            <span key={i} className={scenes.in.includes(i + 1) ? `timeline-scene timeline-kind--${lane.kind}` : 'timeline-scene'} />
          ))}
        </span>
      )}
    </div>
  )
}
