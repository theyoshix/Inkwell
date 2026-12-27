/**
 * Picking up an entry's links to put them in your own order: rows of any
 * height, or tiles in a grid. While one is held the others make way (with
 * CSS `order`, so nothing moves in the document until it's let go), it
 * follows the pointer, and the panel scrolls at its edges. Escape puts it
 * back. Shift+arrow does the same from the keyboard.
 */
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { Id } from '@/domain/types'
import { systemReducesMotion } from '@/ui'
import { movedTo } from './ties'

/** A drag is one once the pointer has gone this far; less is a click. */
const DRAG_FROM = 4
/** This close to the panel's top or bottom, it scrolls. */
const EDGE = 36

interface Box {
  x: number
  y: number
  w: number
  h: number
}

/** Which box a point is in, or nearest to: the place something dragged there would take. */
export function nearestBox(boxes: Box[], x: number, y: number): number {
  const gap = (b: Box) => Math.hypot(Math.max(b.x - x, 0, x - b.x - b.w), Math.max(b.y - y, 0, y - b.y - b.h))
  return boxes.reduce((best, b, i) => (gap(b) < gap(boxes[best]) ? i : best), 0)
}

/** One press of the pointer on a row, and the drag it may become. */
interface Press {
  id: Id
  from: number
  to: number
  /** Where it went down, and where it is now, on the screen. */
  start: { x: number; y: number }
  at: { x: number; y: number }
  /** Where in the row it was taken hold of. */
  grip: { x: number; y: number }
  moved: boolean
  /** The places as they were when it was picked up, within the list. */
  boxes: Box[]
  /** Where each row was last seen, within the list, to slide it from. */
  seen: Map<Id, { x: number; y: number }>
}

/** What a row or tile needs to be picked up. */
export interface TieHandle {
  /** Its place while something is dragged. */
  order?: number
  held: boolean
  onPointerDown?: (e: PointerEvent<HTMLElement>) => void
  onKeyDown?: (e: KeyboardEvent<HTMLElement>) => void
  /** Whether a click is only the end of a drag. */
  wasDrag: () => boolean
}

const scrollerOf = (el: HTMLElement | null): HTMLElement | null =>
  !el ? null : el.scrollHeight > el.clientHeight && /auto|scroll/.test(getComputedStyle(el).overflowY) ? el : scrollerOf(el.parentElement)

/**
 * Drag the children of a list into another order. Each child has its id in
 * `data-tie`, and the list is positioned.
 * @param ids - The ids in the order they're shown.
 * @param sideways - The children sit side by side too (tiles), so one follows the pointer both ways.
 * @param onPlace - Takes the new order. Null while the order can't be changed.
 */
export function useTieDrag(ids: Id[], sideways: boolean, onPlace: ((ids: Id[]) => void) | null) {
  const list = useRef<HTMLUListElement>(null)
  const press = useRef<Press | null>(null)
  const stop = useRef<(() => void) | null>(null)
  const ended = useRef(false)
  const refocus = useRef<Id | null>(null)
  const [drag, setDrag] = useState<{ id: Id; to: number } | null>(null)

  useEffect(() => () => stop.current?.(), [])

  const rows = () => [...(list.current?.children ?? [])] as HTMLElement[]
  /** Keep the held one under the pointer. */
  const follow = (p: Press) => {
    const li = rows().find((r) => r.dataset.tie === p.id)
    const box = list.current?.getBoundingClientRect()
    if (!li || !box) return
    const x = sideways ? p.at.x - box.x - p.grip.x : li.offsetLeft
    const y = p.at.y - box.y - p.grip.y
    li.style.translate = `${x - li.offsetLeft}px ${y - li.offsetTop}px`
    p.seen.set(p.id, { x, y })
  }

  useLayoutEffect(() => {
    const p = press.current
    if (!p?.moved) return
    for (const li of rows()) {
      const id = li.dataset.tie!
      if (id === drag?.id) continue
      li.style.translate = ''
      const to = { x: li.offsetLeft, y: li.offsetTop }
      const was = p.seen.get(id)
      if (was && (was.x !== to.x || was.y !== to.y) && !systemReducesMotion()) li.animate?.({ translate: [`${was.x - to.x}px ${was.y - to.y}px`, '0px 0px'] }, { duration: 140, easing: 'ease-out' })
      p.seen.set(id, to)
    }
    if (drag) follow(p)
    else press.current = null
  })

  // Moved from the keyboard, it's drawn again in its new place: keep it focused.
  useLayoutEffect(() => {
    if (!refocus.current) return
    rows().find((r) => r.dataset.tie === refocus.current)?.querySelector('button')?.focus()
    refocus.current = null
  })

  const begin = (id: Id) => (e: PointerEvent<HTMLElement>) => {
    ended.current = false
    const li = e.currentTarget.closest('li')
    // A finger scrolls the panel.
    if (e.button !== 0 || e.pointerType === 'touch' || !li || !onPlace) return
    stop.current?.()
    const box = li.getBoundingClientRect()
    const start = { x: e.clientX, y: e.clientY }
    const from = ids.indexOf(id)
    const p: Press = { id, from, to: from, start, at: start, grip: { x: start.x - box.x, y: start.y - box.y }, moved: false, boxes: [], seen: new Map() }
    press.current = p
    let frame = 0

    const over = () => {
      const box = list.current?.getBoundingClientRect()
      if (!box) return
      const to = nearestBox(p.boxes, p.at.x - box.x, p.at.y - box.y)
      if (to === p.to) return follow(p)
      p.to = to
      setDrag({ id, to })
    }
    const scroll = () => {
      const box = scroller?.getBoundingClientRect()
      const all = list.current?.getBoundingClientRect()
      // Only as far as there's more of the list that way.
      const up = box && all && all.top < box.top + head ? Math.min(0, p.at.y - box.top - head - EDGE) : 0
      const down = box && all && all.bottom > box.bottom ? Math.max(0, p.at.y - box.bottom + EDGE) : 0
      const by = up + down
      if (scroller && by) {
        scroller.scrollTop += Math.max(-12, Math.min(12, by / 3))
        over()
      }
      frame = requestAnimationFrame(scroll)
    }
    const scroller = scrollerOf(list.current)
    // The panel's header stays put over its top.
    const head = (scroller && parseFloat(getComputedStyle(scroller).scrollPaddingTop)) || 0
    const move = (e: globalThis.PointerEvent) => {
      p.at = { x: e.clientX, y: e.clientY }
      if (!p.moved) {
        if (Math.hypot(p.at.x - start.x, p.at.y - start.y) < DRAG_FROM) return
        p.moved = true
        for (const r of rows()) {
          p.boxes.push({ x: r.offsetLeft, y: r.offsetTop, w: r.offsetWidth, h: r.offsetHeight })
          p.seen.set(r.dataset.tie!, { x: r.offsetLeft, y: r.offsetTop })
        }
        ended.current = true
        setDrag({ id, to: from })
        frame = requestAnimationFrame(scroll)
      }
      over()
    }
    const finish = (keep: boolean) => {
      stop.current?.()
      if (!p.moved) {
        press.current = null
        return
      }
      setDrag(null)
      if (keep && p.to !== from) onPlace(movedTo(ids, from, p.to))
    }
    const up = () => {
      finish(true)
      // The click that ends a drag comes right after; one from the keyboard later is a real one.
      setTimeout(() => (ended.current = false))
    }
    const cancel = () => finish(false)
    const key = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape' || !p.moved) return
      e.preventDefault()
      e.stopPropagation()
      finish(false)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', cancel)
    window.addEventListener('blur', cancel)
    window.addEventListener('keydown', key, true)
    stop.current = () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', cancel)
      window.removeEventListener('blur', cancel)
      window.removeEventListener('keydown', key, true)
      stop.current = null
    }
  }

  const nudge = (id: Id) => (e: KeyboardEvent<HTMLElement>) => {
    const by = e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : 0
    if (!by || !e.shiftKey || !onPlace) return
    e.preventDefault()
    e.stopPropagation()
    const from = ids.indexOf(id)
    if (from + by < 0 || from + by >= ids.length) return
    refocus.current = id
    onPlace(movedTo(ids, from, from + by))
  }

  const shown = drag && movedTo(ids, ids.indexOf(drag.id), drag.to)
  const handle = (id: Id): TieHandle => ({
    ...(shown && { order: shown.indexOf(id) }),
    held: drag?.id === id,
    ...(onPlace && { onPointerDown: begin(id), onKeyDown: nudge(id) }),
    wasDrag: () => ended.current,
  })
  return { list, dragging: !!drag, handle }
}
