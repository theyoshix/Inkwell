import { useState } from 'react'
import { reportText, type CrashReport } from '@/lib/diagnostics/crashReports'
import { writeClipboardText } from '@/lib/platform/clipboard'
import { saveFile } from '@/lib/platform/saveFile'
import { askConfirm, Dialog, Switch, usePrefsStore } from '@/ui'
import { deleteCrashReports, useCrashStore } from './crashStore'
import './crashReports.css'

const when = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })

/**
 * Help → Crash reports…: the reports kept on this computer. Each can be read
 * exactly as it would be saved, given a note on what you were doing, and
 * saved as a text file (or copied) to send yourself; or deleted. Inkwell
 * never sends them.
 */
export function CrashReportsDialog() {
  const open = useCrashStore((s) => s.open)
  return open ? <CrashReports /> : null
}

function CrashReports() {
  const reports = useCrashStore((s) => s.reports)
  const keep = usePrefsStore((s) => s.crashReports)
  const [chosenId, setChosenId] = useState<string | null>(null)
  const chosen = reports.find((r) => r.id === chosenId) ?? reports[0] ?? null
  const close = () => useCrashStore.setState({ open: false })

  const removeAll = async () => {
    if (await askConfirm({ title: 'Delete all crash reports?', message: 'They’re deleted from this computer. This can’t be undone.', confirmLabel: 'Delete all', danger: true })) deleteCrashReports()
  }

  return (
    <Dialog
      title="Crash reports"
      onClose={close}
      width={760}
      initialFocus="action"
      actions={
        <>
          {reports.length > 1 && (
            <button className="crash-left" onClick={() => void removeAll()}>
              Delete all
            </button>
          )}
          <button className="primary" onClick={close}>
            Done
          </button>
        </>
      }
    >
      <div className="crash-dialog">
        <p className="muted crash-note">
          When something goes wrong, Inkwell keeps a short report here, on this computer. Nothing is sent anywhere: to help fix it, save a report and send
          the file yourself. A report holds the error, Inkwell’s version and your system; Inkwell adds nothing from your writing. Read it below before
          you send it.
        </p>
        <Switch label="Keep crash reports on this computer" checked={keep} onChange={(on) => usePrefsStore.getState().set({ crashReports: on })} />
        {reports.length === 0 ? (
          <p className="crash-empty muted">No crash reports. Nothing has gone wrong{keep ? '' : ' that was kept'}.</p>
        ) : (
          <div className="crash-split">
            <ul className="crash-list" aria-label="Crash reports">
              {reports.map((r) => (
                <li key={r.id}>
                  <button aria-current={r.id === chosen?.id ? 'true' : undefined} className={r.id === chosen?.id ? 'crash-item crash-item--on' : 'crash-item'} onClick={() => setChosenId(r.id)}>
                    <span className="crash-item-message">
                      {r.name}: {r.message}
                    </span>
                    <span className="muted crash-item-when">
                      {when(r.lastSeen)}
                      {r.count > 1 ? ` · ${r.count} times` : ''}
                      {r.area ? ` · ${r.area}` : ''}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {chosen && <ReportDetail key={chosen.id} report={chosen} />}
          </div>
        )}
      </div>
    </Dialog>
  )
}

/** One report: a note to add, the text exactly as saved, and what to do with it. */
function ReportDetail({ report }: { report: CrashReport }) {
  const [note, setNote] = useState('')
  const [done, setDone] = useState('')
  const text = reportText(report, note)

  const keep = async () => {
    setDone('')
    try {
      const day = report.lastSeen.slice(0, 10)
      const where = await saveFile({ fileName: `Inkwell crash report ${day}.txt`, data: text, mime: 'text/plain', filterName: 'Text file', extension: 'txt' })
      if (where) setDone(`Saved to ${where}.`)
    } catch (err) {
      setDone(err instanceof Error ? err.message : String(err))
    }
  }
  const copy = async () => setDone((await writeClipboardText(text)) ? 'Copied.' : 'Couldn’t copy it.')
  const remove = async () => {
    if (await askConfirm({ title: 'Delete this crash report?', message: 'It’s deleted from this computer. This can’t be undone.', confirmLabel: 'Delete', danger: true })) deleteCrashReports(report.id)
  }

  return (
    <section className="crash-detail" aria-label="The chosen report">
      <label className="crash-field">
        <span>What were you doing? (optional, goes in the report)</span>
        <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      <pre className="crash-report" tabIndex={0} aria-label="The report, as it will be saved">
        {text}
      </pre>
      <div className="crash-actions">
        <button className="primary" onClick={() => void keep()}>
          Save as a file…
        </button>
        <button onClick={() => void copy()}>Copy</button>
        <button onClick={() => void remove()}>Delete…</button>
        {done && <span className="muted crash-done">{done}</span>}
      </div>
    </section>
  )
}
