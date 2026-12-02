import type { ReactNode } from 'react'
import { MoonPhase } from '../sky/MoonPhase'
import './empty.css'

/** The one thing an empty state offers to do. */
export type EmptyAction = {
  /** The button's words ("Add the first chapter"). */
  label: string
  onClick: () => void
}

/**
 * What a view shows when there's nothing in it yet: a short title, a line
 * saying what will be here, and at most one action. Quiet by design (no
 * illustration); skins may give it a mark (Selene: tonight's moon).
 * `compact` is for small spaces such as a chart or a list inside a panel.
 */
export function EmptyState({ title, children, action, compact = false }: { title: string; children?: ReactNode; action?: EmptyAction; compact?: boolean }) {
  return (
    <div className={compact ? 'empty-state empty-state--compact' : 'empty-state'}>
      {!compact && (
        <span className="empty-mark" aria-hidden>
          <MoonPhase size={28} />
        </span>
      )}
      <p className="empty-title">{title}</p>
      {children && <p className="empty-text">{children}</p>}
      {action && (
        <button className="empty-action" onClick={action.onClick}>
          {action.label}
        </button>
      )}
    </div>
  )
}
