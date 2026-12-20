import type { ReactNode } from 'react'

/**
 * What the companion says on the welcome screen, in a speech bubble pointing
 * at her (or a plain line, for a companion without a character), with an
 * optional smaller line of detail under it. Actions, when there are any, sit
 * under the words.
 */
export function WelcomeBubble({ name, persona, children, detail, actions }: { name: string; persona: boolean; children: ReactNode; detail?: ReactNode; actions?: ReactNode }) {
  return (
    <div className={persona ? 'welcome-bubble' : 'welcome-bubble welcome-bubble--plain'} role="status" aria-live="polite">
      {persona && <span className="welcome-bubble-who">{name}</span>}
      <p className="welcome-bubble-text">{children}</p>
      {detail && <p className="welcome-bubble-detail">{detail}</p>}
      {actions && <div className="welcome-bubble-actions">{actions}</div>}
    </div>
  )
}
