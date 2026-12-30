import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import type { CodexEntry } from '@/domain/types'
import { Icon } from '@/ui'
import { around, barHeight, chapterShort, slotAt, slotSummary, START_SLOT, stripKey, presence, type StripChapter } from './strip'
import { openAtMention, type ChapterPick } from './useChapterPick'
// The panel's quiet buttons first: the strip's own rules build on them.
import './dossier.css'
import './strip.css'

/**
 * Where an entry is in the book, as a strip: a bar for each chapter, taller
 * the more it's named there, with a dot under chapters where one of its
 * details changes. Click, drag or use the arrow keys to look at a chapter: it
 * says how often it's named there and how it first comes in, and the details
 * below read as they stand at that point. Every chapter it's in can be listed
 * underneath.
 *
 * Shows a line of text instead until the entry is in the story.
 */
export function ChapterStrip({ entry, view }: { entry: CodexEntry; view: ChapterPick }) {
  const { strip, appearances, asOf, hasStart, pick } = view
  const slots = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)
  const [listed, setListed] = useState(false)

  const changing = strip.some((c) => c.changes.length > 0)
  if (appearances.length === 0 && !changing && !hasStart) {
    return (
      <p className="dossier-empty">
        Not in the story yet. {entry.name.trim() ? `Chapters that name ${entry.name.trim()} will show here.` : 'Once it has a name, the chapters that use it show here.'}
      </p>
    )
  }

  const first = hasStart ? START_SLOT : 0
  const count = strip.length - first
  const at = asOf ? strip.findIndex((c) => c.chapterId === asOf) : START_SLOT
  const here = strip[at]
  const most = Math.max(0, ...strip.map((c) => c.count))
  const go = (slot: number) => pick(slot === START_SLOT ? null : strip[slot].chapterId)

  const pickUnder = (e: PointerEvent<HTMLDivElement>) => {
    const box = slots.current?.getBoundingClientRect()
    if (!box || strip.length === 0) return
    const slot = slotAt(e.clientX - box.left, box.width, count) + first
    if (slot !== at) go(slot)
  }
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    try {
      // Keep following the pointer when it slips off the strip.
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // Not a live pointer (some pens, tests): it still works while it's over the strip.
    }
    dragging.current = true
    pickUnder(e)
  }
  const letGo = () => {
    dragging.current = false
  }
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const to = stripKey(e.key, at, strip, first)
    if (to === null) return
    e.preventDefault()
    if (to !== at) go(to)
  }

  return (
    <section className={changing ? 'strip strip--changes' : 'strip'} aria-label="Chapters">
      {here ? <Here chapter={here} view={view} /> : <p className="strip-open strip-title">At the start</p>}
      <div
        ref={slots}
        className="strip-slots"
        role="slider"
        tabIndex={0}
        aria-label={`Look at ${entry.name.trim() || 'this entry'} in another chapter`}
        aria-valuemin={first + 1}
        aria-valuemax={strip.length}
        aria-valuenow={at + 1}
        aria-valuetext={here ? slotSummary(here) : 'At the start'}
        style={{ '--slots': count, '--slot-gap': count > 90 ? '0px' : count > 40 ? '1px' : '2px' } as CSSProperties}
        onPointerDown={onPointerDown}
        onPointerMove={(e) => dragging.current && pickUnder(e)}
        onPointerUp={letGo}
        onPointerCancel={letGo}
        onKeyDown={onKeyDown}
      >
        {hasStart && <span className={at === START_SLOT ? 'strip-slot strip-slot--start strip-slot--here' : 'strip-slot strip-slot--start'} data-tip="At the start, before anything changes" />}
        {strip.map((c, i) => (
          <span
            key={c.chapterId}
            className={['strip-slot', c.count === 0 && 'strip-slot--absent', c.changes.length > 0 && 'strip-slot--change', i === at && 'strip-slot--here'].filter(Boolean).join(' ')}
            // The one picked is already spelled out underneath.
            data-tip={i === at ? undefined : slotSummary(c)}
          >
            <span className="strip-bar" style={c.count > 0 ? { height: `${Math.round(barHeight(c.count, most) * 100)}%` } : undefined} />
          </span>
        ))}
      </div>
      <div className="strip-under">{here ? <Under chapter={here} at={at} view={view} /> : <p className="strip-note">Before anything changes.</p>}</div>
      {appearances.length > 0 && (
        <>
          <button className="dossier-quiet strip-toggle" aria-expanded={listed} onClick={() => setListed(!listed)}>
            In {appearances.length} of {strip.length} {strip.length === 1 ? 'chapter' : 'chapters'}
            <Icon name={listed ? 'chevronUp' : 'chevronDown'} size={13} />
          </button>
          {listed && <ChapterList view={view} />}
        </>
      )}
    </section>
  )
}

/** The chapter picked: its number, title and mentions. Click to open it there. */
function Here({ chapter, view }: { chapter: StripChapter; view: ChapterPick }) {
  const seen = view.appearances.find((a) => a.chapterId === chapter.chapterId)
  const title = chapter.title.trim() || 'Untitled'
  return (
    <button
      className="dossier-row strip-open"
      aria-label={`Open chapter ${chapter.index + 1}, ${title}${seen ? ', at the first mention' : ''}`}
      data-tip={seen ? 'Open the chapter at the first mention' : 'Open the chapter'}
      onClick={() => openAtMention(chapter.chapterId, seen?.firstName)}
    >
      <span className="strip-num">{chapter.index + 1}</span>
      <span className="strip-title">{title}</span>
      {chapter.count > 0 && <span className="strip-count">{presence(chapter)}</span>}
      <span className="strip-go">Open →</span>
    </button>
  )
}

/** Under the bars, on one line: how the entry first comes into the chapter picked, or where it is instead. */
function Under({ chapter, at, view }: { chapter: StripChapter; at: number; view: ChapterPick }) {
  const seen = view.appearances.find((a) => a.chapterId === chapter.chapterId)
  return seen ? (
    <p className="strip-line" data-tip={seen.firstLine}>
      {seen.firstLine}
    </p>
  ) : (
    <Absent at={at} view={view} />
  )
}

/** For a chapter that doesn't name the entry: where it was last, and where it comes back. */
function Absent({ at, view }: { at: number; view: ChapterPick }) {
  const { before, after } = around(view.strip, at)
  const jump = (c: StripChapter) => (
    <button className="dossier-quiet strip-jump" aria-label={`chapter ${c.index + 1}`} data-tip={chapterShort(c.index, c.title)} onClick={() => view.pick(c.chapterId)}>
      {c.index + 1}
    </button>
  )
  return (
    <p className="strip-note">
      Not in this one.
      {before && <> Last seen in {jump(before)}</>}
      {before && after && <>, back in {jump(after)}</>}
      {!before && after && <> First seen in {jump(after)}</>}
      {(before || after) && '.'}
    </p>
  )
}

/** Every chapter that names the entry, with its first line there; click one to open it at that line. */
function ChapterList({ view }: { view: ChapterPick }) {
  return (
    <ol className="strip-list">
      {view.appearances.map((a) => (
        <li key={a.chapterId}>
          <button className="dossier-row" aria-current={a.chapterId === view.asOf || undefined} onClick={() => openAtMention(a.chapterId, a.firstName)} data-tip="Open the chapter at the first mention">
            <span className="strip-list-head">
              <span className="strip-num">{a.index + 1}</span>
              <span className="strip-title">{a.title.trim() || 'Untitled'}</span>
              <span className="strip-count">{presence(view.strip.find((c) => c.chapterId === a.chapterId) ?? a)}</span>
            </span>
            <span className="strip-line">{a.firstLine}</span>
          </button>
        </li>
      ))}
    </ol>
  )
}
