import { Handle, NodeResizer, Position, type NodeProps } from '@xyflow/react'
import type { CardSide, CodexKind } from '@/domain/types'
import { ArtSlice } from '@/features/codex/EntryArt'
import { Icon, SHAPES, usePrefsStore } from '@/ui'
import { CHAPTER_STATUSES, moodLabel } from '@/domain/chapterStatus'
import { kindInfo, kindNoun } from '@/domain/kinds'
import { useProjectStore } from '@/features/project/projectStore'
import { nameInitial } from '@/lib/text/names'
import type { ChapterNode, CodexNode, NoteNode, RegionNode } from './buildGraph'
import { REGION_COLORS, REGION_MIN } from './regions'
import { useRef, useState, type CSSProperties } from 'react'
import { useCardEdit, useFinishOnce, useFocusSoon } from './cardEdit'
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
export function LinkPoints({ skip }: { skip?: CardSide }) {
  return (
    <>
      {SIDES.filter(([side]) => side !== skip).map(([side, position]) => (
        <Handle key={side} id={side} type="source" position={position} className="card-link" data-tip="Drag to another card to link them" />
      ))}
    </>
  )
}

/**
 * An entry's face, cut to its kind's shape (circle, rounded square, diamond,
 * hexagon, octagon) with a thin rim in the kind's color: its picture, or its
 * initial when it has none. Used on tokens, in a chapter's cast and in the inspector.
 */
export function CardFace({ kind, name, image, size, className = '' }: { kind: CodexKind; name: string; image?: string; size: number; className?: string }) {
  // Each kind's own shape, so kinds read apart at a glance (a custom kind's is the writer's choice).
  const shape = useProjectStore((s) => kindInfo(s.project, kind).shape)
  const clip = SHAPES[shape].clip
  return (
    <span className={`card-face card-face--${kind} ${className}`} style={{ width: size, height: size, clipPath: clip }} aria-hidden>
      <span className="card-face-inner" style={{ clipPath: clip, fontSize: size * 0.42 }}>
        {image ? <img src={image} alt="" draggable={false} /> : nameInitial(name)}
      </span>
    </span>
  )
}

/**
 * A card's name, or a field for typing it (a new card, F2, or Rename). Enter
 * or clicking away keeps what was typed; Escape cancels. Until it has a name
 * the card shows `unnamed` in its place. Keys stay in the
 * field, so Delete and Backspace edit the name rather than the canvas.
 */
function CardName({ id, name, placeholder, unnamed, block }: { id: string; name: string; placeholder: string; unnamed: string; block?: boolean }) {
  const { editing, finish } = useCardEdit(id)
  if (editing) return <NameField name={name} placeholder={placeholder} finish={finish} />
  const Tag = block ? 'div' : 'span'
  return <Tag className={name.trim() ? 'card-title' : 'card-title card-title--empty'}>{name.trim() ? name : unnamed}</Tag>
}

/**
 * The name field itself. While it's empty there's no text to select, so
 * dragging it moves the card, and the name can still be typed afterwards.
 */
function NameField({ name, placeholder, finish }: { name: string; placeholder: string; finish: (typed: string | null) => void }) {
  const field = useRef<HTMLInputElement>(null)
  useFocusSoon(field)
  const end = useFinishOnce(finish)
  const [empty, setEmpty] = useState(!name)
  return (
    <input
      className={`card-title card-name-input nopan nowheel ${empty ? '' : 'nodrag'}`}
      onChange={(e) => setEmpty(!e.currentTarget.value)}
      defaultValue={name}
      placeholder={placeholder}
      aria-label="Name"
      ref={field}
      spellCheck={false}
      onFocus={(e) => e.currentTarget.select()}
      onKeyDown={(e) => {
        e.stopPropagation()
        if (e.key === 'Enter') end(e.currentTarget.value)
        else if (e.key === 'Escape') end(null)
      }}
      onBlur={(e) => end(e.currentTarget.value)}
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
    />
  )
}

/** At most this many faces on a chapter card; the rest become "+n". */
const CAST_SHOWN = 5

/**
 * A chapter as a page: its number and status, title, synopsis, whose eyes
 * it's seen through, progress toward its target, and the faces of who and what appears in it. Canvas
 * cards are previews only: writing always happens in the unscaled WriteView,
 * because typing inside a zoomed canvas breaks caret, selection and IME.
 */
export function ChapterCard({ id, data, selected }: NodeProps<ChapterNode>) {
  const { chapter, index, cast = [], povs = [] } = data
  const focus = useCardFocus(id)
  const status = CHAPTER_STATUSES.find((s) => s.value === chapter.status)
  const progress = chapter.target ? Math.min(1, chapter.wordCount / chapter.target) : undefined
  return (
    <div className={`card card--chapter ${selected ? 'card--selected' : ''} ${focus ? `is-${focus}` : ''}`} data-tip={chapter.synopsis.length > 90 ? chapter.synopsis : undefined}>
      {/* No point on the left of the first chapter: nothing comes before it. */}
      <LinkPoints skip={index === 0 ? 'left' : undefined} />
      {data.image && <img className="chapter-strip" src={data.image} alt="" draggable={false} />}
      <div className="chapter-head">
        <span className="chapter-num">{index + 1}</span>
        <span className={`status-dot status-dot--${chapter.status}`} aria-hidden />
        <span className="chapter-status">{status?.label ?? chapter.status}</span>
        {chapter.mood && <span className="card-mood">{moodLabel(chapter.mood)}</span>}
      </div>
      <CardName id={id} name={chapter.title} placeholder="Chapter title" unnamed="Untitled chapter" block />
      {chapter.synopsis && <p className="card-body">{chapter.synopsis}</p>}
      {povs.length > 0 && (
        <div className="chapter-pov" data-tip={povs.length > 1 ? `Point of view: ${povs.join(', ')}` : 'Point of view'}>
          <Icon name="eye" size={13} />
          <span>{povs.join(', ')}</span>
        </div>
      )}
      {progress !== undefined && (
        <div className="chapter-progress" data-tip={`${chapter.wordCount.toLocaleString()} of ${chapter.target!.toLocaleString()} words`}>
          <i style={{ width: `${Math.round(progress * 100)}%` }} />
        </div>
      )}
      <div className="chapter-foot">
        <span className="chapter-cast" aria-label={cast.length ? `Appearing: ${cast.map((c) => c.name).join(', ')}` : 'Nobody from the codex appears yet'}>
          {cast.slice(0, CAST_SHOWN).map((c) => (
            <span key={c.id} className="cast-face" data-tip={c.name}>
              <CardFace kind={c.kind} name={c.name} image={c.image} size={20} />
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
  const { entry, chapters, image } = data
  const focus = useCardFocus(id)
  const noun = useProjectStore((s) => kindNoun(kindInfo(s.project, entry.kind)))
  // Opt-in (Show → Art): a slice of its art at the far end, fading in behind the words.
  const showArt = usePrefsStore((s) => s.canvasArt)
  const art = useProjectStore((s) => showArt && !!entry.art && !!s.project.images?.[entry.art])
  return (
    <div className={`card card--token card--${entry.kind} ${art ? 'card--art' : ''} ${selected ? 'card--selected' : ''} ${focus ? `is-${focus}` : ''}`} data-tip={entry.summary || undefined}>
      {art && (
        <span className="token-art">
          <ArtSlice entry={entry} />
        </span>
      )}
      <LinkPoints />
      <CardFace kind={entry.kind} name={entry.name || '?'} image={image} size={38} className="token-face" />
      <span className="token-text">
        <CardName id={id} name={entry.name} placeholder={`Name this ${noun}`} unnamed={`Unnamed ${noun}`} />
        <span className="token-meta">
          {noun}
          {chapters > 0 ? ` · in ${chapters} chapter${chapters === 1 ? '' : 's'}` : ' · not in a chapter yet'}
        </span>
      </span>
    </div>
  )
}

/**
 * A free note: a thought, a reminder, a question, in the manuscript's face on
 * a quiet paper card. Double-click (or F2) to write in it; clicking away,
 * Escape or Ctrl+Enter keeps what's written (a paragraph is too much to lose
 * to Escape). Links join it to any card.
 */
export function NoteCard({ id, data, selected }: NodeProps<NoteNode>) {
  const { editing, finish } = useCardEdit(id)
  const focus = useCardFocus(id)
  const { text } = data.note
  return (
    <div className={`card card--note ${selected ? 'card--selected' : ''} ${focus ? `is-${focus}` : ''} ${editing ? 'is-editing' : ''}`}>
      <LinkPoints />
      {editing ? <NoteField text={text} finish={finish} /> : <p className={text ? 'note-text' : 'note-text note-text--empty'}>{text || 'Empty note'}</p>}
    </div>
  )
}

/** Writing in a note. Keys stay in the field; Enter is a new line. Empty, it can be dragged like a name field. */
function NoteField({ text, finish }: { text: string; finish: (typed: string | null) => void }) {
  const field = useRef<HTMLTextAreaElement>(null)
  useFocusSoon(field)
  const end = useFinishOnce(finish)
  const [empty, setEmpty] = useState(!text)
  return (
    <textarea
      ref={field}
      className={`note-text note-field nopan nowheel ${empty ? '' : 'nodrag'}`}
      onChange={(e) => setEmpty(!e.currentTarget.value)}
      defaultValue={text}
      placeholder="Write a note"
      aria-label="Note"
      onFocus={(e) => e.currentTarget.setSelectionRange(e.currentTarget.value.length, e.currentTarget.value.length)}
      onKeyDown={(e) => {
        e.stopPropagation()
        if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) {
          e.preventDefault()
          end(e.currentTarget.value)
        }
      }}
      onBlur={(e) => end(e.currentTarget.value)}
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
    />
  )
}

/**
 * A region: a named, tinted area behind cards. Only its label takes the
 * pointer (drag it to move the region and everything in it; double-click or
 * F2 to rename); the area itself lets clicks through to the canvas, so you can
 * still pan, box-select and double-click inside it. Selected, it shows resize
 * handles on its edges and corners.
 */
export function RegionCard({ id, data, selected }: NodeProps<RegionNode>) {
  const { region } = data
  const { editing, finish } = useCardEdit(id)
  const color = REGION_COLORS.find((c) => c.id === region.color) ?? REGION_COLORS[0]
  const map = useProjectStore((s) => (region.map ? s.project.images?.[region.map] : undefined))
  const classes = ['region', selected && 'region--selected', map && 'region--map', map && region.mapStrength !== 'full' && 'region--map-faded'].filter(Boolean).join(' ')
  return (
    <div className={classes} style={{ '--region-color': `var(${color.token})` } as CSSProperties}>
      {/* Map mode: the map beneath the region's cards (see regionMaps.ts). */}
      {map && <img className="region-map" src={map} alt="" aria-hidden draggable={false} />}
      <NodeResizer
        isVisible={selected}
        // A map keeps its proportions.
        keepAspectRatio={!!map}
        minWidth={REGION_MIN.w}
        minHeight={REGION_MIN.h}
        lineClassName="region-resize-line"
        handleClassName="region-resize-handle"
        onResizeEnd={(_, box) => useProjectStore.getState().setRegionBox(id, { x: box.x, y: box.y, w: box.width, h: box.height })}
      />
      <div className="region-head" data-tip={editing ? undefined : 'Drag to move the region and what\'s in it'}>
        {editing ? (
          <NameField name={region.label} placeholder="Name this region" finish={finish} />
        ) : (
          <span className={region.label ? 'region-label' : 'region-label region-label--empty'}>{region.label || 'Region'}</span>
        )}
      </div>
    </div>
  )
}
