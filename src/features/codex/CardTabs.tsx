import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { entryLabel } from '@/domain/kinds'
import type { Id } from '@/domain/types'
import { CardFace } from '@/features/canvas/cards'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { dropAt, makeWay, type TabSpan } from './tabDrag'
import { inTabOrder, useFloatingCards } from './pinnedCards'
import './cardTabs.css'

/** A drag is one once the pointer has gone this far; less is a click. */
const DRAG_FROM = 4

/** A tab being dragged: which, how far, where the tabs were when it was picked up, and the place it's over. */
interface Drag {
  id: Id
  from: number
  to: number
  dx: number
  tabs: TabSpan[]
}

/**
 * The folded cards (see FloatingCards) as tabs along the top of the workspace:
 * they float over a canvas, and a page makes room for them inside its frame.
 * Click one to open its card; drag it, or Shift+arrow with it focused, to
 * change its place.
 */
export function CardTabs() {
  const project = useProjectStore((s) => s.project)
  const cards = useFloatingCards((s) => s.cards)
  const onBoard = useWorkspaceStore((s) => s.view === 'canvas' || s.view === 'ideas')
  const strip = useRef<HTMLDivElement>(null)
  const press = useRef<{ id: Id; x: number; drag: Drag | null } | null>(null)
  // The click that ends a drag isn't one.
  const dragged = useRef(false)
  const [drag, setDrag] = useState<Drag | null>(null)

  const folded = inTabOrder(cards.filter((c) => c.collapsed && project.codex[c.entryId]))
  if (folded.length === 0) return null
  const ids = folded.map((c) => c.entryId)

  /** Give the tab at `from` the place `to`. */
  const place = (from: number, to: number) => {
    if (from === to || to < 0 || to >= ids.length) return
    const others = ids.filter((_, i) => i !== from)
    useFloatingCards.getState().moveTab(ids[from], others[to] ?? null)
  }
  const begin = (id: Id) => (e: PointerEvent<HTMLButtonElement>) => {
    dragged.current = false
    if (e.button !== 0) return
    press.current = { id, x: e.clientX, drag: null }
    try {
      // Keep getting moves when the pointer leaves the strip.
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // Not a live pointer (some pens, tests): moves still arrive while it's over the tab.
    }
  }
  const move = (e: PointerEvent) => {
    const p = press.current
    if (!p) return
    const dx = e.clientX - p.x
    if (!p.drag && Math.abs(dx) < DRAG_FROM) return
    const from = p.drag?.from ?? ids.indexOf(p.id)
    const tabs = p.drag?.tabs ?? [...strip.current!.children].map((el) => {
      const box = el.getBoundingClientRect()
      return { x: box.x, w: box.width }
    })
    p.drag = { id: p.id, from, to: dropAt(tabs, from, dx), dx, tabs }
    dragged.current = true
    setDrag(p.drag)
  }
  const end = (keep: boolean) => () => {
    const done = press.current?.drag
    press.current = null
    setDrag(null)
    if (done && keep) place(done.from, done.to)
  }
  const onKeyDown = (i: number) => (e: KeyboardEvent) => {
    const by = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
    if (!by || !e.shiftKey) return
    e.preventDefault()
    e.stopPropagation()
    place(i, i + by)
  }

  return (
    <div ref={strip} className={['card-tabs', !onBoard && 'card-tabs--page', drag && 'card-tabs--dragging'].filter(Boolean).join(' ')} role="toolbar" aria-label="Folded cards">
      {ids.map((id, i) => {
        const entry = project.codex[id]
        const name = entryLabel(project, entry)
        const held = drag?.id === id
        const shift = !drag ? 0 : held ? drag.dx : makeWay(drag.tabs, drag.from, drag.to, i)
        return (
          <button
            key={id}
            className={held ? 'card-tab card-tab--held' : 'card-tab'}
            style={shift ? { transform: `translateX(${shift}px)` } : undefined}
            data-tip={drag ? undefined : `Open ${name}'s card (drag to reorder)`}
            aria-keyshortcuts="Shift+ArrowLeft Shift+ArrowRight"
            onPointerDown={begin(id)}
            onPointerMove={move}
            onPointerUp={end(true)}
            onPointerCancel={end(false)}
            onKeyDown={onKeyDown(i)}
            onClick={() => {
              if (dragged.current) dragged.current = false
              else useFloatingCards.getState().setCollapsed(id, false)
            }}
          >
            <CardFace kind={entry.kind} name={entry.name || '?'} image={entry.image ? project.images?.[entry.image] : undefined} size={20} />
            <span>{name}</span>
          </button>
        )
      })}
    </div>
  )
}
