import { Handle, Position, type NodeProps } from '@xyflow/react'
import type { CardSide } from '@/domain/types'
import { CHAPTER_STATUSES, moodLabel } from '@/domain/chapterStatus'
import type { ChapterNode, CodexNode } from './buildGraph'
import { useCardFocus } from './cardFocus'

const SIDES: [CardSide, Position][] = [
  ['top', Position.Top],
  ['right', Position.Right],
  ['bottom', Position.Bottom],
  ['left', Position.Left],
]

/**
 * A card's link points: one on each side, each working both ways (start a
 * line from any of them, end it on any point of another card). Shown on hover.
 */
function LinkPoints({ skip }: { skip?: CardSide }) {
  return (
    <>
      {SIDES.filter(([side]) => side !== skip).map(([side, position]) => (
        <Handle key={side} id={side} type="source" position={position} className="card-link" data-tip="Drag to another card to link them" />
      ))}
    </>
  )
}

/** At most this many faces on a chapter card; the rest become "+n". */
const CAST_SHOWN = 5

/**
 * A chapter as a page: its number and status, title, synopsis, progress
 * toward its target, and the faces of who and what appears in it. Canvas
 * cards are previews only: writing always happens in the unscaled WriteView,
 * because typing inside a zoomed canvas breaks caret, selection and IME.
 */
export function ChapterCard({ id, data, selected }: NodeProps<ChapterNode>) {
  const { chapter, index, cast = [] } = data
  const focus = useCardFocus(id)
  const status = CHAPTER_STATUSES.find((s) => s.value === chapter.status)
  const progress = chapter.target ? Math.min(1, chapter.wordCount / chapter.target) : undefined
  return (
    <div className={`card card--chapter ${selected ? 'card--selected' : ''} ${focus ? `is-${focus}` : ''}`} data-tip={chapter.synopsis.length > 90 ? chapter.synopsis : undefined}>
      {/* No point on the left of the first chapter: nothing comes before it. */}
      <LinkPoints skip={index === 0 ? 'left' : undefined} />
      <div className="chapter-head">
        <span className="chapter-num">{index + 1}</span>
        <span className={`status-dot status-dot--${chapter.status}`} aria-hidden />
        <span className="chapter-status">{status?.label ?? chapter.status}</span>
        {chapter.mood && <span className="card-mood">{moodLabel(chapter.mood)}</span>}
      </div>
      <div className="card-title">{chapter.title}</div>
      {chapter.synopsis && <p className="card-body">{chapter.synopsis}</p>}
      {progress !== undefined && (
        <div className="chapter-progress" data-tip={`${chapter.wordCount.toLocaleString()} of ${chapter.target!.toLocaleString()} words`}>
          <i style={{ width: `${Math.round(progress * 100)}%` }} />
        </div>
      )}
      <div className="chapter-foot">
        <span className="chapter-cast" aria-label={cast.length ? `Appearing: ${cast.map((c) => c.name).join(', ')}` : 'Nobody from the codex appears yet'}>
          {cast.slice(0, CAST_SHOWN).map((c) => (
            <span key={c.id} className={`cast-face cast-face--${c.kind}`} data-tip={c.name}>
              {c.name.charAt(0).toUpperCase()}
            </span>
          ))}
          {cast.length > CAST_SHOWN && <span className="cast-more">+{cast.length - CAST_SHOWN}</span>}
        </span>
        <span>{chapter.wordCount.toLocaleString()} words</span>
      </div>
    </div>
  )
}

/**
 * A codex entry as a token: a round face in its kind's color (a portrait,
 * later, for characters), its name, and how many chapters it's in. Its
 * summary shows on hover; click to inspect. Drag from any point onto another
 * card to link them.
 */
export function CodexCard({ id, data, selected }: NodeProps<CodexNode>) {
  const { entry, chapters } = data
  const focus = useCardFocus(id)
  return (
    <div className={`card card--token card--${entry.kind} ${selected ? 'card--selected' : ''} ${focus ? `is-${focus}` : ''}`} data-tip={entry.summary || undefined}>
      <LinkPoints />
      <span className={`token-face cast-face--${entry.kind}`} aria-hidden>
        {entry.name.charAt(0).toUpperCase()}
      </span>
      <span className="token-text">
        <span className="card-title">{entry.name}</span>
        <span className="token-meta">
          {entry.kind}
          {chapters > 0 ? ` · in ${chapters} chapter${chapters === 1 ? '' : 's'}` : ' · not in a chapter yet'}
        </span>
      </span>
    </div>
  )
}
