import { useEffect, useRef } from 'react'
import { turned } from './spreads'

/** The pages being turned. */
interface Turning {
  /** The page open, from 0. */
  page: number
  count: number
  facing: boolean
  onPage: (page: number) => void
}

/**
 * Arrow keys, Page Up and Down, Home and End turn pages, wherever focus is
 * (a click on a page leaves it nowhere) but in a field or a menu.
 * @param listening Whether these pages have the keyboard now.
 */
export function usePageKeys({ page, count, facing, onPage }: Turning, listening: () => boolean): void {
  const onKey = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return
    if (e.target instanceof Element && e.target.closest('input, textarea, [contenteditable="true"], [role^="menu"]')) return
    if (!listening()) return
    const [back, forward] = [turned(page, count, facing, -1), turned(page, count, facing, 1)]
    const to: Record<string, number | null> = { ArrowLeft: back, PageUp: back, ArrowRight: forward, PageDown: forward, Home: 0, End: count - 1 }
    if (!(e.key in to) || !count) return
    e.preventDefault()
    e.stopPropagation()
    const next = to[e.key]
    if (next !== null && next !== page) onPage(next)
  }
  const latest = useRef(onKey)
  useEffect(() => {
    latest.current = onKey
  })
  useEffect(() => {
    const listen = (e: KeyboardEvent) => latest.current(e)
    window.addEventListener('keydown', listen, true)
    return () => window.removeEventListener('keydown', listen, true)
  }, [])
}
