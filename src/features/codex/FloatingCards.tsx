import { useEffect, useRef, useState, useSyncExternalStore, type PointerEvent as ReactPointerEvent } from 'react'
import { useRevealCard } from '@/features/canvas/useRevealCard'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { Icon } from '@/ui'
import { EntryDossier } from './EntryDossier'
import { EntryMenuButton } from './EntryMenu'
import { watchClicks } from './clicked'
import { resized, settleRect, useFloatingCards, type Edge, type PinnedCard, type Rect } from './pinnedCards'
import './floatingCards.css'

/**
 * Every open pinned card, floating over the app (see pinnedCards.ts); folded
 * ones are tabs above the workspace (CardTabs). Mounted once in the shell, so cards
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

  // New cards open beside what was clicked.
  useEffect(watchClicks, [])

  // Cards whose entry is gone (deleted, or undone away) aren't shown; they come back if it does.
  const open = cards.filter((c) => !c.collapsed && codex[c.entryId])
  if (open.length === 0) return null
  return (
    <div className="floating-layer" aria-label="Pinned cards">
      {open.map((c) => (
        <FloatingCard key={c.entryId} card={c} />
      ))}
    </div>
  )
}

const onResize = (changed: () => void) => {
  window.addEventListener('resize', changed)
  return () => window.removeEventListener('resize', changed)
}

/** Where a card can be resized from. */
const EDGES: Edge[] = ['w', 'e', 's', 'sw', 'se']

type Gesture = { kind: 'move' | Edge; startX: number; startY: number; from: Rect }

/**
 * One floating card: drag it by its header, resize it from its sides, its
 * bottom or a corner; let go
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
  // Fitted to the window as it is now; where it was put is kept, for when there's room again.
  const w = useSyncExternalStore(onResize, () => window.innerWidth)
  const h = useSyncExternalStore(onResize, () => window.innerHeight)
  const rect = live ?? settleRect(card, { w, h })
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
    gesture.current = { kind, startX: e.clientX, startY: e.clientY, from: { x: rect.x, y: rect.y, w: rect.w, h: rect.h } }
    store.raise(card.entryId)
  }
  const move = (e: ReactPointerEvent<HTMLElement>) => {
    const g = gesture.current
    if (!g) return
    const dx = e.clientX - g.startX
    const dy = e.clientY - g.startY
    const next = g.kind === 'move' ? { ...g.from, x: g.from.x + dx, y: g.from.y + dy } : resized(g.from, g.kind, dx, dy)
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
      {EDGES.map((edge) => (
        <span key={edge} className={`floating-resize floating-resize--${edge}`} aria-hidden onPointerDown={begin(edge)} onPointerMove={move} onPointerUp={end} onPointerCancel={end} />
      ))}
    </section>
  )
}
