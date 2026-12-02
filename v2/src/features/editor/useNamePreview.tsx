import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react'
import type { Id } from '@/domain/types'
import { useFloatingCards } from '@/features/codex/pinnedCards'
import { NamePreview } from './NamePreview'

/** Pause before a name's preview shows, so sweeping the pointer over prose doesn't flash cards. */
const SHOW_MS = 350
/** Grace before it hides, so moving between words doesn't flicker. */
const HIDE_MS = 120

/** The codex name under the pointer, if any (marked by the CodexNames extension). */
const nameAt = (target: EventTarget | null): HTMLElement | null =>
  target instanceof Element ? target.closest<HTMLElement>('.codex-name[data-entry]') : null

/**
 * Names in the prose: hover one for a quick read-only preview of its card,
 * Ctrl+click (Cmd+click on a Mac) to pin it as a floating card. A plain click
 * only places the cursor, so writing never pops cards open.
 *
 * @returns Handlers for the editor's host element, and the preview to render.
 */
export function useNamePreview() {
  const [shown, setShown] = useState<{ entryId: Id; rect: DOMRect } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const onMouseOver = (e: ReactMouseEvent) => {
    const el = nameAt(e.target)
    clearTimeout(timer.current)
    if (!el) {
      timer.current = setTimeout(() => setShown(null), HIDE_MS)
      return
    }
    const entryId = el.dataset.entry!
    timer.current = setTimeout(() => setShown({ entryId, rect: el.getBoundingClientRect() }), shown ? 0 : SHOW_MS)
  }
  const onMouseLeave = () => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setShown(null), HIDE_MS)
  }
  // Heard before the editor (capture), so a Ctrl+click pins instead of moving the cursor.
  const onMouseDownCapture = (e: ReactMouseEvent) => {
    const el = nameAt(e.target)
    if (!el || !(e.ctrlKey || e.metaKey) || e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()
    clearTimeout(timer.current)
    setShown(null)
    useFloatingCards.getState().pin(el.dataset.entry!)
  }
  // Typing hides it.
  const onKeyDown = () => {
    clearTimeout(timer.current)
    setShown(null)
  }

  return {
    handlers: { onMouseOver, onMouseLeave, onMouseDownCapture, onKeyDown },
    preview: shown && <NamePreview entryId={shown.entryId} anchor={shown.rect} />,
  }
}
