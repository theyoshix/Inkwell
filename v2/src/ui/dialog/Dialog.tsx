import { useEffect, useRef, type ReactNode } from 'react'
import './dialog.css'

interface DialogProps {
  title: string
  onClose: () => void
  children: ReactNode
  /** Buttons row; rendered right-aligned. */
  actions?: ReactNode
  width?: number
  /**
   * What gets focus on open: the first field (default), or the primary action
   * button, for dialogs that are mostly for reading (fields further down).
   */
  initialFocus?: 'field' | 'action'
}

/**
 * Themed modal. Escape or a backdrop click closes it; focus moves to the first
 * field and returns to where it was on close.
 */
export function Dialog({ title, onClose, children, actions, width = 420, initialFocus = 'field' }: DialogProps) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const previous = document.activeElement
    const selector = initialFocus === 'action' ? '.dialog-actions button.primary' : 'input, textarea, button.select, button.primary'
    const first = ref.current?.querySelector<HTMLElement>(selector)
    first?.focus()
    return () => {
      if (previous instanceof HTMLElement) previous.focus({ preventScroll: true })
    }
    // Runs once per open: `initialFocus` is fixed for a dialog's lifetime.
  }, [initialFocus])

  // Escape with focus outside the dialog (the focused button went away, or the
  // writer clicked the dialog's padding) still closes the topmost dialog.
  // Keys inside reach the handler below first and stop there.
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      const open = document.querySelectorAll('.dialog')
      if (open[open.length - 1] === ref.current) onCloseRef.current()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="dialog-backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={ref}
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={{ width }}
        onKeyDown={(e) => {
          e.stopPropagation()
          if (e.key === 'Escape') onClose()
        }}
      >
        <h2 className="dialog-title">{title}</h2>
        <div className="dialog-body">{children}</div>
        {actions && <div className="dialog-actions">{actions}</div>}
      </div>
    </div>
  )
}
