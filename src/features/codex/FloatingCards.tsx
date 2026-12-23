import { kindInfo, kindNoun } from '@/domain/kinds'
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { CardFace } from '@/features/canvas/cards'
import { useRevealCard } from '@/features/canvas/useRevealCard'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { Icon } from '@/ui'
import { EntryDossier } from './EntryDossier'
import { EntryMenuButton } from './EntryMenu'
import { settleRect, useFloatingCards, type PinnedCard, type Rect } from './pinnedCards'
import './floatingCards.css'

/**
 * Every pinned card, floating over the app (see pinnedCards.ts), and the
 * tabs of folded ones along the bottom. Mounted once in the shell, so cards
 * stay open across canvas, writing, outline and timeline; the shell leaves it
 * out in focus mode.
 */
export function FloatingCards() {
  const projectId = useProjectStore((s) => s.project.id)
  const codex = useProjectStore((s) => s.project.codex)
  const { cards, load } = useFloatingCards()

  // Another project: show its cards.
  useEffect(() => {
    if (useFloatingCards.getState().projectId !== projectId) load(projectId)
  }, [projectId, load])

  // Cards whose entry is gone (deleted, or undone away) aren't shown; they come back if it does.
  const live = cards.filter((c) => codex[c.entryId])
  const open = live.filter((c) => !c.collapsed)
  const folded = live.filter((c) => c.collapsed)
  if (live.length === 0) return null
  return (
    <div className="floating-layer" aria-label="Pinned cards">
      {open.map((c) => (
        <FloatingCard key={c.entryId} card={c} />
      ))}
      {folded.length > 0 && (
        <div className="floating-tabs" role="toolbar" aria-label="Folded cards">
          {folded.map((c) => (
            <FoldedTab key={c.entryId} card={c} />
          ))}
        </div>
      )}
    </div>
  )
}

/** A folded card: its face and name; click to open it again. */
function FoldedTab({ card }: { card: PinnedCard }) {
  const entry = useProjectStore((s) => s.project.codex[card.entryId])
  const image = useProjectStore((s) => (entry?.image ? s.project.images?.[entry.image] : undefined))
  const kinds = useProjectStore((s) => s.project.kinds)
  if (!entry) return null
  return (
    <button className="floating-tab" onClick={() => useFloatingCards.getState().setCollapsed(card.entryId, false)} data-tip={`Open ${entry.name}'s card`}>
      <CardFace kind={entry.kind} name={entry.name || '?'} image={image} size={20} />
      <span>{entry.name || `Unnamed ${kindNoun(kindInfo({ kinds }, entry.kind))}`}</span>
    </button>
  )
}

type Gesture = { kind: 'move' | 'resize'; startX: number; startY: number; from: Rect }

/**
 * One floating card: drag it by its header, resize it from the corner; let go
 * near an edge and it snaps there. Clicking anywhere on it brings it forward.
 */
function FloatingCard({ card }: { card: PinnedCard }) {
  const entry = useProjectStore((s) => s.project.codex[card.entryId])
  const store = useFloatingCards.getState()
  // While dragging, the card follows the pointer locally; the store hears where it ends up.
  const [live, setLive] = useState<Rect | null>(null)
  // The latest position, read when the pointer lets go (a render may not have caught up yet).
  const latest = useRef<Rect | null>(null)
  const gesture = useRef<Gesture | null>(null)
  const rect = live ?? card
  const onCanvas = useWorkspaceStore((s) => s.view === 'canvas')
  const reveal = useRevealCard()

  /** Back into the canvas's side panel. From another view that means going to the canvas, to the entry's card. */
  const popIn = () => {
    const ws = useWorkspaceStore.getState()
    store.unpin(card.entryId)
    if (!onCanvas) {
      ws.showCanvas()
      ws.focusCard(card.entryId)
    }
    ws.inspectEntry(card.entryId)
    if (onCanvas) reveal(card.entryId)
  }

  const begin = (kind: Gesture['kind']) => (e: ReactPointerEvent<HTMLElement>) => {
    if (e.button !== 0) return
    // Buttons and fields in the header keep their own clicks.
    if (kind === 'move' && (e.target as Element).closest('button, input, textarea')) return
    e.preventDefault()
    try {
      // Keep getting moves when the pointer outruns the card.
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // Not a live pointer (some pens, tests): moves still arrive while it's over the card.
    }
    gesture.current = { kind, startX: e.clientX, startY: e.clientY, from: { x: card.x, y: card.y, w: card.w, h: card.h } }
    store.raise(card.entryId)
  }
  const move = (e: ReactPointerEvent<HTMLElement>) => {
    const g = gesture.current
    if (!g) return
    const dx = e.clientX - g.startX
    const dy = e.clientY - g.startY
    const next = g.kind === 'move' ? { ...g.from, x: g.from.x + dx, y: g.from.y + dy } : { ...g.from, w: g.from.w + dx, h: g.from.h + dy }
    // Keep it on screen while moving; the snap to an edge comes when it's let go.
    latest.current = g.kind === 'move' ? next : settleRect(next, { w: window.innerWidth, h: window.innerHeight })
    setLive(latest.current)
  }
  const end = () => {
    if (gesture.current && latest.current) store.place(card.entryId, latest.current)
    gesture.current = null
    latest.current = null
    setLive(null)
  }

  if (!entry) return null
  return (
    <section
      className="floating-card"
      style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}
      aria-label={`${entry.name || 'Entry'}'s card`}
      onPointerDownCapture={() => store.raise(card.entryId)}
    >
      <EntryDossier
        entryId={card.entryId}
        layout="compact"
        onOpenEntry={(id) => store.pin(id)}
        grab={{ onPointerDown: begin('move'), onPointerMove: move, onPointerUp: end, onPointerCancel: end }}
        tools={
          <>
            <button className="icon-btn" aria-label="Fold to a tab" data-tip="Fold to a tab" onClick={() => store.setCollapsed(card.entryId, true)}>
              <Icon name="minus" size={14} />
            </button>
            <button
              className="icon-btn"
              aria-label="Pop back into the side panel"
              data-tip={onCanvas ? 'Pop back in: show it in the side panel again' : 'Pop back in: go to the canvas, with this in its side panel'}
              onClick={popIn}
            >
              <Icon name="popin" size={14} />
            </button>
            <EntryMenuButton entryId={card.entryId} />
            <button className="icon-btn" aria-label="Close this card" data-tip="Close" onClick={() => store.unpin(card.entryId)}>
              <Icon name="close" size={14} />
            </button>
          </>
        }
      />
      <span
        className="floating-resize"
        aria-hidden
        onPointerDown={begin('resize')}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
      />
    </section>
  )
}
