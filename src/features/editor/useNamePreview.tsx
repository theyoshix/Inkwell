import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react'
import type { Id } from '@/domain/types'
import { useFloatingCards } from '@/features/codex/pinnedCards'
import { lookUpWord } from '@/features/languages/languages'
import { useLanguagesStore } from '@/features/languages/languagesStore'
import { WordPreview } from '@/features/languages/WordPreview'
import { useProjectStore } from '@/features/project/projectStore'
import { NamePreview } from './NamePreview'

/** Pause before a name's preview shows, so sweeping the pointer over prose doesn't flash cards. */
const SHOW_MS = 350
/** Grace before it hides, so moving between words doesn't flicker. */
const HIDE_MS = 120

/** The codex name, or word of the story's languages, under the pointer, if any (marked by the CodexNames extension). */
const nameAt = (target: EventTarget | null): HTMLElement | null =>
  target instanceof Element ? target.closest<HTMLElement>('.codex-name[data-entry], .lang-word[data-word]') : null

/**
 * Names in the prose: hover one for a quick read-only preview of its card,
 * Ctrl+click (Cmd+click on a Mac) to pin it as a floating card. A plain click
 * only places the cursor, so writing never pops cards open. A word of the
 * story's own languages shows its meaning, and Ctrl+click its dictionary.
 *
 * @returns Handlers for the editor's host element, and the preview to render.
 */
export function useNamePreview() {
  const [shown, setShown] = useState<{ entryId?: Id; word?: string; rect: DOMRect } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const onMouseOver = (e: ReactMouseEvent) => {
    const el = nameAt(e.target)
    clearTimeout(timer.current)
    if (!el) {
      timer.current = setTimeout(() => setShown(null), HIDE_MS)
      return
    }
    const { entry: entryId, word } = el.dataset
    timer.current = setTimeout(() => setShown({ entryId, word, rect: el.getBoundingClientRect() }), shown ? 0 : SHOW_MS)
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
    const { entry, word = '' } = el.dataset
    if (entry) return useFloatingCards.getState().pin(entry)
    const [found] = lookUpWord(useProjectStore.getState().project.languages, word)
    if (found) useLanguagesStore.getState().show(found.language.id, { word: found.word.word })
  }
  // Typing hides it.
  const onKeyDown = () => {
    clearTimeout(timer.current)
    setShown(null)
  }

  return {
    handlers: { onMouseOver, onMouseLeave, onMouseDownCapture, onKeyDown },
    preview: shown && (shown.entryId ? <NamePreview entryId={shown.entryId} anchor={shown.rect} /> : <WordPreview word={shown.word ?? ''} anchor={shown.rect} />),
  }
}
