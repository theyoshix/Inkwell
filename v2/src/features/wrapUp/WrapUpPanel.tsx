import { useWrapUpStore } from './wrapUpStore'
import './wrapUp.css'

/**
 * The session wrap-up, in the companion's panel: two lines on what changed
 * today in the chapter just left, with "Keep as a note" and a close button.
 * Quiet: nothing shows unless it's switched on (Settings → Companion).
 */
export function WrapUpPanel() {
  const w = useWrapUpStore()
  if (w.status === 'idle') return null
  return (
    <section className="proof wrap-up" aria-label="Session wrap-up" aria-live="polite">
      <div className="proof-head">
        <strong>Today in “{w.title}”</strong>
        <span className="muted">{w.status === 'thinking' ? `${w.by} is looking over your changes…` : ''}</span>
        {w.status === 'ready' &&
          (w.noteId ? (
            <span className="muted wrap-up-kept">Kept as a note</span>
          ) : (
            <button className="icon-btn" onClick={w.keep} data-tip="Put these two lines on the story map as a note">
              Keep as a note
            </button>
          ))}
        <button className="icon-btn" onClick={w.dismiss} aria-label="Close" data-tip={w.status === 'thinking' ? 'Never mind' : 'Close'}>
          ×
        </button>
      </div>
      {w.status === 'ready' && w.lines.map((l, i) => <p key={i} className="proof-note wrap-up-line">{l}</p>)}
      {w.error && <p className="proof-error">{w.error}</p>}
    </section>
  )
}
