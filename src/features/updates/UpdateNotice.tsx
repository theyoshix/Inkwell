import { useLibraryStore } from '@/features/library/libraryStore'
import { Dialog } from '@/ui'
import { installUpdate, updateLater, useUpdateStore } from './updateStore'
import './updates.css'

const percent = (p: number | null) => (p === null ? null : Math.round(p * 100))

/**
 * A small note at the bottom left when a newer version is offered: what's
 * new, install and restart, or later (on the welcome screen the companion's
 * bubble offers it instead). While it installs, its progress. Quiet: no
 * sound, no animation, never in front of a dialog.
 */
export function UpdateNotice() {
  const status = useUpdateStore((s) => s.status)
  const laterFor = useUpdateStore((s) => s.laterFor)
  const detailsOpen = useUpdateStore((s) => s.detailsOpen)
  // On the welcome screen the companion offers it herself, in her bubble.
  const welcome = useLibraryStore((s) => s.showing)

  if (status.kind === 'installing') {
    const done = percent(status.progress)
    return (
      <div className="update-notice" role="status">
        <p className="update-notice-text">{done === 100 ? 'Installing… Inkwell will restart.' : done === null ? 'Downloading the update…' : `Downloading the update… ${done}%`}</p>
        <div className="update-progress" role="progressbar" aria-label="Update download" aria-valuemin={0} aria-valuemax={100} aria-valuenow={done ?? undefined}>
          <i style={{ width: `${done ?? 100}%` }} className={done === null ? 'update-progress--unknown' : undefined} />
        </div>
      </div>
    )
  }
  if (status.kind !== 'available') return null
  const { update } = status
  return (
    <>
      {laterFor !== update.version && !welcome && (
        <div className="update-notice" role="status">
          <p className="update-notice-text">
            Inkwell {update.version} is ready to install.
          </p>
          <div className="update-notice-actions">
            <button onClick={() => useUpdateStore.setState({ detailsOpen: true })}>What’s new</button>
            <button onClick={updateLater}>Later</button>
            <button className="primary" onClick={() => void installUpdate()}>
              Install and restart
            </button>
          </div>
        </div>
      )}
      {detailsOpen && (
        <Dialog
          title={`Inkwell ${update.version}`}
          onClose={() => useUpdateStore.setState({ detailsOpen: false })}
          width={560}
          initialFocus="action"
          actions={
            <>
              <button onClick={updateLater}>Later</button>
              <button className="primary" onClick={() => void installUpdate()}>
                Install and restart
              </button>
            </>
          }
        >
          <p className="muted update-meta">
            You have {update.currentVersion}.{update.date ? ` Released ${new Date(update.date).toLocaleDateString(undefined, { dateStyle: 'medium' })}.` : ''} Your work is saved
            first, then Inkwell closes to install and opens again.
          </p>
          <div className="update-notes">{update.notes?.trim() || 'No notes came with this version.'}</div>
        </Dialog>
      )}
    </>
  )
}
