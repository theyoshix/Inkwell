/**
 * New versions of Inkwell: checked quietly as soon as the desktop app
 * starts (unless the writer turned that off), or on request (Help → Check for
 * updates…). An update is only offered: nothing downloads or installs until
 * the writer says so, and their work is saved first.
 */
import { create } from 'zustand'
import { useProjectStore } from '@/features/project/projectStore'
import { findUpdate, restartApp, updatesSupported, type AvailableUpdate } from '@/lib/platform/updater'
import { showMessage, usePrefsStore } from '@/ui'

/** Where the update stands. */
export type UpdateStatus =
  | { kind: 'idle' }
  | { kind: 'checking' }
  | { kind: 'available'; update: AvailableUpdate }
  /** Downloading (progress 0..1, or null while the size is unknown), then installing. */
  | { kind: 'installing'; update: AvailableUpdate; progress: number | null }

interface UpdateState {
  status: UpdateStatus
  /** The writer said "Later" to this version: no notice for it again this session. */
  laterFor: string | null
  /** The What's new dialog is open. */
  detailsOpen: boolean
}

/** The update state, for the notice, the dialog and Settings. */
export const useUpdateStore = create<UpdateState>()(() => ({ status: { kind: 'idle' }, laterFor: null, detailsOpen: false }))

/**
 * How long after startup the quiet check waits, ms. None: the offer should
 * come before the writer is into their work, not interrupt it later.
 * (It still runs after the first paint, and never holds up opening a project.)
 */
export const LAUNCH_CHECK_DELAY = 0

let source: () => Promise<AvailableUpdate | null> = findUpdate
let supported = updatesSupported

/**
 * Replace where updates come from (tests, and trying the notice in the
 * browser preview). Pass nothing to go back to the update server.
 */
export function setUpdateSource(next?: () => Promise<AvailableUpdate | null>): void {
  source = next ?? findUpdate
  supported = next ? true : updatesSupported
}

/** The error's message, for telling the writer. */
const reason = (e: unknown) => (e instanceof Error ? e.message : String(e))

/**
 * Ask for a newer version. Quiet (the check at startup): an update shows the
 * notice, anything else says nothing. Asked for (Help, Settings): the answer
 * is always said, including "you're up to date" and a failed check.
 */
export async function checkForUpdates({ quiet }: { quiet: boolean }): Promise<void> {
  const { status } = useUpdateStore.getState()
  if (status.kind === 'checking' || status.kind === 'installing') return
  if (!supported) {
    if (!quiet) await showMessage({ title: 'Updates', message: 'Updates come with the desktop app. This preview always runs the newest version.' })
    return
  }
  useUpdateStore.setState({ status: { kind: 'checking' } })
  try {
    const update = await source()
    if (update) {
      useUpdateStore.setState((s) => ({ status: { kind: 'available', update }, laterFor: quiet ? s.laterFor : null }))
      return
    }
    useUpdateStore.setState({ status: { kind: 'idle' } })
    if (!quiet) await showMessage({ title: 'Up to date', message: `This is the newest version of Inkwell (${__APP_VERSION__}).` })
  } catch (e) {
    useUpdateStore.setState({ status: { kind: 'idle' } })
    if (!quiet) await showMessage({ title: "Couldn't check for updates", message: `${reason(e)} Check your connection and try again later.` })
  }
}

/** Hide the notice for the offered version until next time Inkwell starts (or the writer checks again). */
export function updateLater(): void {
  const { status } = useUpdateStore.getState()
  useUpdateStore.setState({ laterFor: status.kind === 'available' ? status.update.version : null, detailsOpen: false })
}

/**
 * Install the offered update: save the open project, download, install, and
 * restart. If the work can't be saved, the update waits: nothing is lost to it.
 */
export async function installUpdate(): Promise<void> {
  const { status } = useUpdateStore.getState()
  if (status.kind !== 'available') return
  const { update } = status
  useUpdateStore.setState({ status: { kind: 'installing', update, progress: null }, detailsOpen: false })
  const project = useProjectStore.getState()
  if (project.location) {
    await project.saveNow()
    if (useProjectStore.getState().saveState === 'error') {
      useUpdateStore.setState({ status: { kind: 'available', update } })
      await showMessage({ title: 'Update waiting', message: "Your work couldn't be saved, so the update waits rather than close Inkwell. Save your work (File, Save as… if the folder can't be written to), then install it." })
      return
    }
  }
  try {
    await update.install((progress) => useUpdateStore.setState({ status: { kind: 'installing', update, progress } }))
    await restartApp()
  } catch (e) {
    useUpdateStore.setState({ status: { kind: 'available', update } })
    await showMessage({ title: "Couldn't install the update", message: `${reason(e)} Your work is saved. Try again later, or download Inkwell ${update.version} from its release page.` })
  }
}

/**
 * The quiet check, right at startup, when the writer allows it. Call
 * once from the app shell.
 * @returns a function that cancels it (if it hasn't run yet).
 */
export function scheduleLaunchCheck(delay = LAUNCH_CHECK_DELAY): () => void {
  const timer = setTimeout(() => {
    if (supported && usePrefsStore.getState().checkForUpdates) void checkForUpdates({ quiet: true })
  }, delay)
  return () => clearTimeout(timer)
}
