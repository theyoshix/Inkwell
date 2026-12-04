import { useEffect, useRef } from 'react'
import { Icon } from '@/ui'
import { useCanvasFilterStore } from './canvasFilter'

/**
 * The canvas Find box (Ctrl+F on the canvas): type to light up the cards that
 * match and dim the rest; Enter and Shift+Enter step through them, framing
 * each in turn; Escape closes. Searches only the cards the filter shows.
 */
export function CanvasFind({ query, onQuery, count, index, hiddenMatches, onStep }: {
  query: string
  onQuery: (q: string) => void
  /** How many shown cards match. */
  count: number
  /** Which match is framed (0-based). */
  index: number
  /** Matches among cards the filter hides, to say so. */
  hiddenMatches: number
  onStep: (by: 1 | -1) => void
}) {
  const field = useRef<HTMLInputElement>(null)
  const focusTick = useCanvasFilterStore((s) => s.findFocus)
  const close = useCanvasFilterStore((s) => s.closeFind)

  // Opening (or Ctrl+F again while open) puts the keyboard here, with the text selected.
  useEffect(() => {
    field.current?.focus()
    field.current?.select()
  }, [focusTick])

  const status = !query.trim()
    ? ''
    : count === 0
      ? hiddenMatches ? `${hiddenMatches} hidden by the filter` : 'No cards'
      : `${index + 1} of ${count}${hiddenMatches ? ` (+${hiddenMatches} hidden)` : ''}`

  return (
    <div className="canvas-find" role="search">
      <Icon name="search" size={15} />
      <input
        ref={field}
        value={query}
        placeholder="Find cards"
        aria-label="Find cards on the canvas"
        spellCheck={false}
        onChange={(e) => onQuery(e.target.value)}
        onKeyDown={(e) => {
          e.stopPropagation()
          if (e.key === 'Enter') {
            e.preventDefault()
            onStep(e.shiftKey ? -1 : 1)
          } else if (e.key === 'Escape') {
            e.preventDefault()
            close()
          }
        }}
      />
      <span className="canvas-find-count" aria-live="polite">{status}</span>
      <button disabled={count < 2} onClick={() => onStep(-1)} data-tip="Previous match" data-tip-keys="Shift+Enter" aria-label="Previous match"><Icon name="chevronUp" size={15} /></button>
      <button disabled={count < 2} onClick={() => onStep(1)} data-tip="Next match" data-tip-keys="Enter" aria-label="Next match"><Icon name="chevronDown" size={15} /></button>
      <button onClick={close} data-tip="Close" data-tip-keys="Escape" aria-label="Close Find"><Icon name="close" size={15} /></button>
    </div>
  )
}
