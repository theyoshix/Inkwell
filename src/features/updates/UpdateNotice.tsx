import { useLibraryStore } from '@/features/library/libraryStore'
import { useActiveCompanion } from '@/features/lunaris/companionStore'
import { CompanionPortrait } from '@/features/lunaris/LunarisAvatar'
import { Dialog } from '@/ui'
import mascot from '@/assets/brand/mascot-standing.png'
import { installUpdate, updateLater, useUpdateStore } from './updateStore'
import { highlights, notesBlocks, offerLine, progressLine, type Run } from './updateTalk'
import './updates.css'

const percent = (p: number | null) => (p === null ? null : Math.round(p * 100))

/** A line of release notes, bold where the notes say so. */
function Runs({ runs }: { runs: Run[] }) {
  return runs.map((r, i) => (r.bold ? <strong key={i}>{r.text}</strong> : <span key={i}>{r.text}</span>))
}

/** Release notes as headings, paragraphs and lists (see notesBlocks). */
function Notes({ notes }: { notes: string }) {
  return notesBlocks(notes).map((b, i) =>
    b.kind === 'heading' ? (
      <h3 key={i}>
        <Runs runs={b.text} />
      </h3>
    ) : b.kind === 'list' ? (
      <ul key={i}>
        {b.items.map((item, j) => (
          <li key={j}>
            <Runs runs={item} />
          </li>
        ))}
      </ul>
    ) : (
      <p key={i}>
        <Runs runs={b.text} />
      </p>
    ),
  )
}

/**
 * The note at the bottom left when a newer version is offered, inside a
 * project (on the welcome screen the companion's bubble offers it instead).
 * The companion brings it up in their own voice, with the version and a few
 * lines of what's new; What's new shows the rest, Later puts it off for the
 * session, Install and restart saves first. While it downloads, its progress,
 * still in their voice. Quiet: no sound, never in front of a dialog, and it
 * only slides in (or not at all, with reduced motion).
 */
export function UpdateNotice() {
  const status = useUpdateStore((s) => s.status)
  const laterFor = useUpdateStore((s) => s.laterFor)
  const detailsOpen = useUpdateStore((s) => s.detailsOpen)
  const companion = useActiveCompanion()
  const who = { persona: companion.look !== 'none' }
  // On the welcome screen the companion offers it herself, in her bubble.
  const welcome = useLibraryStore((s) => s.showing)

  const face = (mood: 'happy' | 'thinking') =>
    who.persona && (
      <div className="update-notice-face">
        <CompanionPortrait companion={companion} mood={mood} size={44} live={mood === 'thinking'} />
      </div>
    )

  if (status.kind === 'installing') {
    const done = percent(status.progress)
    return (
      <div className="update-notice" role="status">
        {face('thinking')}
        <div className="update-notice-body">
          <span className="update-notice-version">Inkwell {status.update.version}</span>
          <p className="update-notice-text">{progressLine(who, done)}</p>
          <div className="update-progress" role="progressbar" aria-label="Update download" aria-valuemin={0} aria-valuemax={100} aria-valuenow={done ?? undefined}>
            <i style={done === null ? undefined : { width: `${done}%` }} className={done === null ? 'update-progress--unknown' : undefined} />
          </div>
        </div>
      </div>
    )
  }
  if (status.kind !== 'available') return null
  const { update } = status
  const news = highlights(update.notes)
  return (
    <>
      {laterFor !== update.version && !welcome && (
        <div className="update-notice" role="status">
          {face('happy')}
          <div className="update-notice-body">
            {who.persona && <span className="update-notice-who">{companion.name}</span>}
            <p className="update-notice-text">{offerLine(who, update.version)}</p>
            {news.lines.length > 0 && (
              <ul className="update-notice-news" aria-label="What's new">
                {news.lines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            )}
            <div className="update-notice-actions">
              <button onClick={() => useUpdateStore.setState({ detailsOpen: true })}>What’s new</button>
              <button onClick={updateLater}>Later</button>
              <button className="primary" onClick={() => void installUpdate()}>
                Install and restart
              </button>
            </div>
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
          {companion.look === 'lunaris' && <img className="update-mascot" src={mascot} alt="" />}
          <p className="muted update-meta">
            You have {update.currentVersion}.{update.date ? ` Released ${new Date(update.date).toLocaleDateString(undefined, { dateStyle: 'medium' })}.` : ''} Your work is saved
            first, then Inkwell closes to install and opens again.
          </p>
          <div className="update-notes">{update.notes?.trim() ? <Notes notes={update.notes} /> : <p>No notes came with this version.</p>}</div>
        </Dialog>
      )}
    </>
  )
}
