import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { entryLabel } from '@/domain/kinds'
import type { Id } from '@/domain/types'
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
 * stays open in every view, and closes the panel. Its left edge resizes it.
 */
export function CodexInspector() {
  const id = useWorkspaceStore((s) => s.inspectedEntryId)
  const inspectEntry = useWorkspaceStore((s) => s.inspectEntry)
  const project = useProjectStore((s) => s.project)
  const savedWidth = usePrefsStore((s) => s.entryPanelWidth)
  // While its edge is dragged the panel follows the pointer; the preference hears where it ends up.
  const [dragged, setDragged] = useState<number | null>(null)
  // The links followed to get here. Opening a card any other way starts over.
  const [trail, setTrail] = useState<{ from: Id[]; at: Id | null }>({ from: [], at: null })
  const reveal = useRevealCard()
  if (!id || !project.codex[id]) return null

  const width = dragged ?? savedWidth
  const from = trail.at === id ? trail.from.filter((f) => project.codex[f]) : []
  const back = from.at(-1)
  const show = (to: Id, trailTo: Id[]) => {
    setTrail({ from: trailTo, at: to })
    inspectEntry(to)
    reveal(to)
  }

  return (
    <aside className="inspector" style={{ '--panel-width': `${width}px` } as CSSProperties} aria-label="Entry details" data-area="inspector">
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
                useFloatingCards.getState().pin(id)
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
      <WidthHandle
        width={width}
        onDrag={setDragged}
        onDone={(px) => {
          setDragged(null)
          usePrefsStore.getState().set({ entryPanelWidth: px })
        }}
      />
    </aside>
  )
}

/** The panel's left edge: drag it (or use the arrow keys) to make the panel wider or narrower. */
function WidthHandle({ width, onDrag, onDone }: { width: number; onDrag: (px: number) => void; onDone: (px: number) => void }) {
  const drag = useRef<{ x: number; width: number; now: number } | null>(null)
  const begin = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    e.preventDefault()
    try {
      // Keep getting moves when the pointer outruns the edge.
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // Not a live pointer (some pens, tests): moves still arrive while it's over the edge.
    }
    drag.current = { x: e.clientX, width, now: width }
  }
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d) return
    d.now = entryPanelWidth(d.width + d.x - e.clientX)
    onDrag(d.now)
  }
  const end = () => {
    if (drag.current) onDone(drag.current.now)
    drag.current = null
  }
  const nudge = (e: KeyboardEvent<HTMLDivElement>) => {
    const by = e.key === 'ArrowLeft' ? 20 : e.key === 'ArrowRight' ? -20 : 0
    if (!by) return
    e.preventDefault()
    onDone(entryPanelWidth(width + by))
  }
  return (
    <div
      className="inspector-edge"
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize the entry panel"
      aria-valuemin={ENTRY_PANEL.least}
      aria-valuemax={ENTRY_PANEL.most}
      aria-valuenow={width}
      tabIndex={0}
      onPointerDown={begin}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onKeyDown={nudge}
    />
  )
}
