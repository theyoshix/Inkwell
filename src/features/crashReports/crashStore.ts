import { create } from 'zustand'
import { addReport, isNoise, makeReport, readCrashReports, type CaughtError, type CrashContext, type CrashReport } from '@/lib/diagnostics/crashReports'
import { isTauri } from '@/lib/platform/env'
import { usePrefsStore, useThemeStore } from '@/ui'
import { useWorkspaceStore } from '@/features/project/workspaceStore'

const KEY = 'inkwell:crashes'

interface CrashState {
  /** Kept reports, newest first. */
  reports: CrashReport[]
  /** The Crash reports dialog is open. */
  open: boolean
}

function load(): CrashReport[] {
  try {
    return readCrashReports(JSON.parse(localStorage.getItem(KEY) ?? '[]'))
  } catch {
    return []
  }
}

function save(reports: CrashReport[]) {
  try {
    if (reports.length) localStorage.setItem(KEY, JSON.stringify(reports))
    else localStorage.removeItem(KEY)
  } catch {
    // storage full or unavailable: the reports still show this session
  }
}

/** Crash reports kept on this computer, and whether their dialog is open (Help → Crash reports…). */
export const useCrashStore = create<CrashState>()(() => ({ reports: load(), open: false }))

/** The app around a crash: version, desktop or browser, the system, the skin (built-in id only) and the view. */
export function crashContext(): CrashContext {
  const theme = useThemeStore.getState().theme
  return {
    version: __APP_VERSION__,
    shell: isTauri ? 'desktop' : 'browser',
    system: typeof navigator === 'undefined' ? 'unknown' : navigator.userAgent.slice(0, 200),
    // A writer's own skin is named by the skin it's made from, not its name.
    skin: theme.extends ? `own skin, made from ${theme.extends}` : theme.id,
    view: useWorkspaceStore.getState().view,
  }
}

let recording = false

/**
 * Keep a report of an error (when the writer keeps crash reports). Never
 * throws: a failure while recording is dropped rather than looping.
 */
export function recordCrash(caught: CaughtError): void {
  if (recording || isNoise(caught.error) || !usePrefsStore.getState().crashReports) return
  recording = true
  try {
    const report = makeReport(caught, crashContext(), new Date(), `crash-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`)
    const reports = addReport(useCrashStore.getState().reports, report)
    useCrashStore.setState({ reports })
    save(reports)
  } catch {
    // nothing to do
  } finally {
    recording = false
  }
}

/** Delete one report, or all of them. */
export function deleteCrashReports(id?: string): void {
  const reports = id ? useCrashStore.getState().reports.filter((r) => r.id !== id) : []
  useCrashStore.setState({ reports })
  save(reports)
}

/**
 * Catch errors nothing else caught (thrown in event handlers, timers, failed
 * promises) and keep reports of them. Render errors are caught by
 * `CrashBoundary`. Call once at startup.
 * @returns a function that stops catching (tests).
 */
export function installCrashHandlers(target: Window = window): () => void {
  const onError = (e: ErrorEvent) => recordCrash({ kind: 'error', error: e.error ?? e.message })
  const onRejection = (e: PromiseRejectionEvent) => recordCrash({ kind: 'promise', error: e.reason })
  target.addEventListener('error', onError)
  target.addEventListener('unhandledrejection', onRejection)
  return () => {
    target.removeEventListener('error', onError)
    target.removeEventListener('unhandledrejection', onRejection)
  }
}
