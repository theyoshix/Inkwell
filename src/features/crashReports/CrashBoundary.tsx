import { saveFileWithSystemDialog } from '@/lib/platform/saveFile'
import { Component, useEffect, useState, type ErrorInfo, type ReactNode } from 'react'
import { reportText } from '@/lib/diagnostics/crashReports'
import { useProjectStore } from '@/features/project/projectStore'
import { recordCrash, useCrashStore } from './crashStore'
import './crashReports.css'

interface BoundaryProps {
  /** What this part of the app is, for the report and the message: "the canvas". */
  area: string
  /** `app`: the whole window (saves the work, offers a reload); `part`: one panel or view. */
  scope: 'app' | 'part'
  /** When this changes (say, another view is chosen), the part is tried again. */
  resetKey?: string
  children: ReactNode
}

interface BoundaryState {
  failed: boolean
  /** The resetKey the failure happened under. */
  failedAt?: string
}

/**
 * Catches errors while drawing part of the app, keeps a crash report, and
 * shows a calm message in that part's place instead of a blank window. The
 * rest of the app keeps working; the whole-window one saves the work first.
 */
export class CrashBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { failed: false }

  static getDerivedStateFromError(): Partial<BoundaryState> {
    return { failed: true }
  }

  // A failure is tied to the resetKey it happened under: when that changes, try again.
  static getDerivedStateFromProps(props: BoundaryProps, state: BoundaryState): Partial<BoundaryState> | null {
    if (!state.failed) return state.failedAt === props.resetKey ? null : { failedAt: props.resetKey }
    return state.failedAt === props.resetKey ? null : { failed: false, failedAt: props.resetKey }
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    recordCrash({ kind: 'render', error, area: this.props.area, componentStack: info.componentStack ?? undefined })
  }

  render() {
    if (!this.state.failed) return this.props.children
    const retry = () => this.setState({ failed: false })
    return this.props.scope === 'app' ? <AppCrashed /> : <PartCrashed area={this.props.area} onRetry={retry} />
  }
}

let saving: Promise<string> | null = null

/**
 * Save the open project after the window crashed (once, however often it's
 * asked). The store still holds the project; only drawing it failed.
 * @returns 'saved', 'unsaved' (no folder yet), or why the save failed.
 */
function saveAfterCrash(): Promise<string> {
  saving ??= (async () => {
    const { location, saveState, saveNow } = useProjectStore.getState()
    if (!location) return 'unsaved'
    if (saveState === 'saved') return 'saved'
    try {
      await saveNow()
    } catch (err) {
      return err instanceof Error ? err.message : String(err)
    }
    const after = useProjectStore.getState()
    return after.saveState === 'error' ? (after.saveError ?? 'The save failed.') : 'saved'
  })()
  return saving
}

/** One panel or view failed: say so, and offer to try again. */
function PartCrashed({ area, onRetry }: { area: string; onRetry: () => void }) {
  return (
    <div className="crash-part" role="alert">
      <p className="crash-title">Something went wrong in {area}.</p>
      <p className="muted crash-note">The rest of Inkwell still works, and nothing was lost.</p>
      <div className="crash-actions">
        <button className="primary" onClick={onRetry}>
          Try again
        </button>
        <button onClick={() => useCrashStore.setState({ open: true })}>Crash reports…</button>
      </div>
    </div>
  )
}

/**
 * The whole window failed. Save the project now (the store still holds it),
 * then offer a reload and the crash report. Built only from plain elements
 * and the project store, so it doesn't lean on whatever broke.
 */
function AppCrashed() {
  const [status, setStatus] = useState<string | null>(null)
  useEffect(() => {
    let live = true
    void saveAfterCrash().then((s) => live && setStatus(s))
    return () => {
      live = false
    }
  }, [])
  const [showReport, setShowReport] = useState(false)
  const [note, setNote] = useState('')
  const report = useCrashStore((s) => s.reports[0])

  const [savedTo, setSavedTo] = useState('')
  const keep = async () => {
    if (!report) return
    try {
      const where = await saveFileWithSystemDialog({ fileName: 'Inkwell crash report.txt', data: reportText(report, note), mime: 'text/plain', filterName: 'Text file', extension: 'txt' })
      if (where) setSavedTo(`Saved to ${where}.`)
    } catch (err) {
      setSavedTo(err instanceof Error ? err.message : String(err))
    }
  }

  return (
    <div className="crash-app" role="alert">
      <div className="crash-card">
        <h1 className="crash-title">Inkwell hit a problem</h1>
        <p className="crash-note">
          {status === null && 'Saving your work…'}
          {status === 'saved' && 'Your work is saved.'}
          {status === 'unsaved' && 'This project hasn’t been saved to a folder yet, so it couldn’t be saved now.'}
          {status !== null && status !== 'saved' && status !== 'unsaved' && `Your work couldn’t be saved: ${status}`}
        </p>
        <p className="muted crash-note">
          Reloading usually sets it right.{report ? ' A crash report was kept on this computer; nothing is sent anywhere unless you save it and send it yourself.' : ''}
        </p>
        {report && (
          <>
            <label className="crash-field">
              <span>What were you doing? (optional, goes in the report)</span>
              <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
            </label>
            <button className="crash-link" aria-expanded={showReport} onClick={() => setShowReport(!showReport)}>
              {showReport ? 'Hide the report' : 'What the report says'}
            </button>
            {showReport && <pre className="crash-report">{reportText(report, note)}</pre>}
          </>
        )}
        <div className="crash-actions">
          <button className="primary" disabled={status === null} onClick={() => window.location.reload()}>
            Reload Inkwell
          </button>
          {report && <button onClick={() => void keep()}>Save the crash report…</button>}
        </div>
        {savedTo && <p className="muted crash-note">{savedTo}</p>}
      </div>
    </div>
  )
}
