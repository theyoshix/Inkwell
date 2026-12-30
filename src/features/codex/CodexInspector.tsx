import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { entryLabel } from '@/domain/kinds'
import type { Id } from '@/domain/types'
import { usePanelPlace } from '@/features/canvas/panelPlace'
import { useRevealCard } from '@/features/canvas/useRevealCard'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { ENTRY_PANEL, entryPanelWidth, Icon, usePrefsStore } from '@/ui'
import { EntryDossier } from './EntryDossier'
import { EntryMenuButton } from './EntryMenu'
import { useFloatingCards } from './pinnedCards'
import './codex.css'

/**
 * The canvas's side panel for the selected entry: its full dossier
 * (EntryDossier), as tall as what's in it. Following a link shows that entry
 * here instead, with a way back. "Pop out" pins it as a floating card that
 * stays open in every view, and closes the panel. It opens beside the card it
 * was opened from (useRevealCard), and its edge away from the card, its bottom and the
 * corner between them resize it.
 */
export function CodexInspector() {
  const id = useWorkspaceStore((s) => s.inspectedEntryId)
  const inspectEntry = useWorkspaceStore((s) => s.inspectEntry)
  const project = useProjectStore((s) => s.project)
  const savedWidth = usePrefsStore((s) => s.entryPanelWidth)
  const savedHeight = usePrefsStore((s) => s.entryPanelHeight)
  // While an edge is dragged the panel follows the pointer; the preferences hear where it ends up.
  const [dragged, setDragged] = useState<PanelSize | null>(null)
  // The links followed to get here. Opening a card any other way starts over.
  const [trail, setTrail] = useState<{ from: Id[]; at: Id | null }>({ from: [], at: null })
  const reveal = useRevealCard()
  const place = usePanelPlace((s) => s.place)
  const panel = useRef<HTMLElement>(null)
  // Closed: next time it's wherever it's opened from.
  const closed = !id
  useEffect(() => {
    if (closed) usePanelPlace.setState({ place: null })
  }, [closed])
  if (!id || !project.codex[id]) return null

  const { width, height } = dragged ?? { width: savedWidth, height: savedHeight }
  const from = trail.at === id ? trail.from.filter((f) => project.codex[f]) : []
  const back = from.at(-1)
  const show = (to: Id, trailTo: Id[]) => {
    setTrail({ from: trailTo, at: to })
    inspectEntry(to)
    // It stays where it's being read; the canvas moves to show who it's about now.
    reveal(to, true)
  }

  return (
    <aside
      ref={panel}
      className={['inspector', place?.side === 'right' && 'inspector--right', height !== null && 'inspector--sized'].filter(Boolean).join(' ')}
      style={{ '--panel-width': `${width}px`, ...(height !== null && { height }), ...(place && { '--panel-x': `${place.x}px`, '--panel-y': `${place.y}px` }) } as CSSProperties}
      aria-label="Entry details" data-area="inspector"
    >
      <EntryDossier
        entryId={id}
        layout="full"
        onOpenEntry={(to) => show(to, [...from, id])}
        trail={
          back && (
            <button className="dossier-quiet" onClick={() => show(back, from.slice(0, -1))} aria-label={`Back to ${entryLabel(project, project.codex[back])}`}>
              <Icon name="chevronLeft" size={14} />
              <span>{entryLabel(project, project.codex[back])}</span>
            </button>
          )
        }
        tools={
          <>
            <button
              className="icon-btn"
              aria-label="Pop out as a floating card"
              data-tip="Pop out: keep this card open while you write"
              onClick={() => {
                // Right where it is, as big as it is.
                const box = panel.current?.getBoundingClientRect()
                useFloatingCards.getState().pin(id, box?.width ? { x: box.x, y: box.y, w: box.width, h: box.height } : undefined)
                inspectEntry(null)
              }}
            >
              <Icon name="popout" size={15} />
            </button>
            <EntryMenuButton entryId={id} />
            <button className="icon-btn" onClick={() => inspectEntry(null)} aria-label="Close" data-tip="Close">
              <Icon name="close" size={15} />
            </button>
          </>
        }
      />
      {/* Its top only where there's canvas above it. */}
      {EDGES.filter((edge) => edge !== 'top' || place).map((edge) => (
        <SizeHandle
          key={edge}
          edge={edge}
          size={{ width, height }}
          top={place?.y ?? EDGE}
          grows={place?.side === 'right' ? 1 : -1}
          onDrag={setDragged}
          onDone={(size) => {
            setDragged(null)
            usePrefsStore.getState().set({ entryPanelWidth: size.width, entryPanelHeight: size.height })
          }}
        />
      ))}
    </aside>
  )
}

/** The panel's size; a height of null is as tall as what's in it. */
interface PanelSize {
  width: number
  height: number | null
}

/** The room the panel keeps from the canvas's top and bottom. */
const EDGE = 12

type PanelEdge = 'side' | 'top' | 'bottom' | 'corner'
const EDGES: PanelEdge[] = ['side', 'top', 'bottom', 'corner']

/**
 * Something to drag the panel's size by: its free side (its right when `grows`
 * is 1, its left when -1), its top, its bottom, or the corner. The arrow
 * keys do it too. A double-click on any but the side goes back to as
 * tall as what's in it.
 */
function SizeHandle({ edge, size, top, grows, onDrag, onDone }: { edge: PanelEdge; size: PanelSize; top: number; grows: 1 | -1; onDrag: (size: PanelSize) => void; onDone: (size: PanelSize) => void }) {
  const drag = useRef<{ x: number; y: number; width: number; height: number; tallest: number; top: number; now: PanelSize | null } | null>(null)
  const wide = edge === 'side' || edge === 'corner'
  const tall = edge !== 'side'
  const up = edge === 'top'
  /** How tall the panel is, and how tall it can get this way before the canvas ends. */
  const measure = (el: Element) => {
    const panel = el.closest('.inspector')!.getBoundingClientRect()
    const room = el.closest('.inspector')!.parentElement!.getBoundingClientRect()
    return { height: panel.height, tallest: Math.max(ENTRY_PANEL.shortest, up ? panel.bottom - room.top - EDGE : room.bottom - EDGE - panel.top) }
  }
  /** Its top follows when that's what's dragged, so its bottom stays put. */
  const moveTop = (y: number) => {
    const { place } = usePanelPlace.getState()
    if (up && place) usePanelPlace.setState({ place: { ...place, y } })
  }
  const heightOf = (px: number, tallest: number) => Math.round(Math.min(tallest, Math.max(ENTRY_PANEL.shortest, px)))
  const begin = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    e.preventDefault()
    try {
      // Keep getting moves when the pointer outruns the edge.
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // Not a live pointer (some pens, tests): moves still arrive while it's over the edge.
    }
    drag.current = { x: e.clientX, y: e.clientY, width: size.width, ...measure(e.currentTarget), top, now: null }
  }
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d) return
    d.now = {
      width: wide ? entryPanelWidth(d.width + grows * (e.clientX - d.x)) : size.width,
      height: tall ? heightOf(d.height + (up ? d.y - e.clientY : e.clientY - d.y), d.tallest) : size.height,
    }
    if (d.now.height !== null) moveTop(d.top + d.height - d.now.height)
    onDrag(d.now)
  }
  const end = () => {
    // A click that didn't go anywhere leaves it as it is.
    if (drag.current?.now) onDone(drag.current.now)
    drag.current = null
  }
  const nudge = (e: KeyboardEvent<HTMLDivElement>) => {
    const across = e.key === 'ArrowLeft' ? -20 : e.key === 'ArrowRight' ? 20 : 0
    const down = e.key === 'ArrowUp' ? -20 : e.key === 'ArrowDown' ? 20 : 0
    if (!(wide && across) && !(tall && down)) return
    e.preventDefault()
    const { height, tallest } = measure(e.currentTarget)
    const next = heightOf(height + (up ? -down : down), tallest)
    if (tall) moveTop(top + height - next)
    onDone({ width: across && wide ? entryPanelWidth(size.width + grows * across) : size.width, height: down && tall ? next : size.height })
  }
  // The corner is for the pointer: the keyboard has the two edges.
  const named =
    edge === 'corner'
      ? { 'aria-hidden': true }
      : {
          role: 'separator',
          tabIndex: 0,
          'aria-orientation': tall ? ('horizontal' as const) : ('vertical' as const),
          'aria-label': tall ? `Resize the entry panel from its ${edge}` : 'Resize the entry panel',
          ...(wide && { 'aria-valuemin': ENTRY_PANEL.least, 'aria-valuemax': ENTRY_PANEL.most, 'aria-valuenow': size.width }),
        }
  return (
    <div
      className={`inspector-edge inspector-edge--${edge}`}
      {...named}
      onPointerDown={begin}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onDoubleClick={tall ? () => onDone({ width: size.width, height: null }) : undefined}
      onKeyDown={nudge}
    />
  )
}
