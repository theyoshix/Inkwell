/**
 * Crash reports: what went wrong, kept on this computer, and written out as a
 * plain text file only when the writer chooses to save one (to send it
 * themselves). Nothing here is ever sent anywhere.
 *
 * A report holds the error (name, message, stack), where it happened and a
 * little context (version, platform, skin, view). Never the project's text,
 * titles, codex or keys; user names in paths are replaced, likely secrets
 * removed and long messages cut, so an error that quotes something can't
 * carry much of it.
 */

/** Where an error was caught. */
export type CrashKind = 'render' | 'error' | 'promise'

/** One kept crash report (repeats of the same error are counted, not kept twice). */
export interface CrashReport {
  id: string
  kind: CrashKind
  /** What was showing, for render errors: "the canvas", "the companion", "Inkwell". */
  area?: string
  name: string
  message: string
  stack: string
  /** React's component stack, for render errors. */
  componentStack?: string
  /** First and last time it happened (ISO), and how many times. */
  firstSeen: string
  lastSeen: string
  count: number
  /** Inkwell's version, "desktop" or "browser", the system, the skin and view. */
  context: CrashContext
}

/** The app around a crash. */
export interface CrashContext {
  version: string
  shell: 'desktop' | 'browser'
  system: string
  skin: string
  view: string
}

/** What a caught error is turned into. */
export interface CaughtError {
  kind: CrashKind
  error: unknown
  area?: string
  componentStack?: string
}

/** How many reports are kept (the oldest go first). */
export const MAX_REPORTS = 10
const MESSAGE_MAX = 400
const STACK_LINES = 30
const LINE_MAX = 300

/**
 * Remove what shouldn't leave the computer: user names in paths, things that
 * look like keys or tokens, and email addresses.
 */
export function redact(text: string): string {
  return text
    .replace(/([A-Za-z]:[\\/]+(?:Users|Documents and Settings)[\\/]+)[^\\/\s'"`:)]+/gi, '$1<user>')
    .replace(/(\/(?:Users|home)\/)[^/\s'"`:)]+/g, '$1<user>')
    .replace(/\b(?:sk|pk|rk|key|tok|ghp|gho|xox[abp])[-_][A-Za-z0-9_-]{12,}/g, '<key removed>')
    .replace(/\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]{8,}/gi, '$1 <removed>')
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '<email removed>')
}

const cut = (text: string, max: number) => (text.length > max ? `${text.slice(0, max)}…` : text)

/** Name, message and stack of anything thrown, redacted and cut to size. */
export function describeError(error: unknown): { name: string; message: string; stack: string } {
  let name = 'Error'
  let message: string
  let stack = ''
  if (error instanceof Error) {
    name = error.name || 'Error'
    message = error.message
    stack = error.stack ?? ''
  } else if (typeof error === 'string') {
    message = error
  } else {
    try {
      message = JSON.stringify(error) ?? String(error)
    } catch {
      message = String(error)
    }
  }
  // The stack starts with "Name: message"; the message is kept on its own.
  const lines = stack
    .split('\n')
    .map((l) => l.trimEnd())
    .filter((l) => /^\s*at\s|@/.test(l))
    .slice(0, STACK_LINES)
    .map((l) => cut(redact(l), LINE_MAX))
  return { name: cut(redact(name), 80), message: cut(redact(message), MESSAGE_MAX), stack: lines.join('\n') }
}

/**
 * Errors not worth a report: the browser's own harmless warnings and errors
 * from other sites' scripts (which carry no detail).
 */
export function isNoise(error: unknown): boolean {
  const message = error instanceof Error ? error.message : typeof error === 'string' ? error : ''
  return /^ResizeObserver loop/.test(message) || message === 'Script error.' || (error instanceof Error && error.name === 'AbortError')
}

/** What makes two reports the same error: name, message, and where it was thrown. */
export function signatureOf(r: Pick<CrashReport, 'kind' | 'name' | 'message' | 'stack' | 'area'>): string {
  return [r.kind, r.area ?? '', r.name, r.message, r.stack.split('\n')[0] ?? ''].join('|')
}

/** A new report for an error. */
export function makeReport(caught: CaughtError, context: CrashContext, now: Date, id: string): CrashReport {
  const { name, message, stack } = describeError(caught.error)
  const when = now.toISOString()
  const componentStack = caught.componentStack
    ? caught.componentStack
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .slice(0, STACK_LINES)
        .map((l) => cut(redact(l), LINE_MAX))
        .join('\n')
    : undefined
  return { id, kind: caught.kind, area: caught.area, name, message, stack, componentStack, firstSeen: when, lastSeen: when, count: 1, context }
}

/**
 * Add a report to the kept ones: a repeat of one already kept is counted
 * (and moves to the top); otherwise it's added, and the oldest go past `max`.
 */
export function addReport(reports: readonly CrashReport[], report: CrashReport, max = MAX_REPORTS): CrashReport[] {
  const sig = signatureOf(report)
  const same = reports.find((r) => signatureOf(r) === sig)
  if (same) {
    const counted = { ...same, count: same.count + 1, lastSeen: report.lastSeen, context: report.context }
    return [counted, ...reports.filter((r) => r !== same)]
  }
  return [report, ...reports].slice(0, max)
}

const KIND_LABEL: Record<CrashKind, string> = {
  render: 'Drawing the screen failed',
  error: 'An error nothing caught',
  promise: 'A failed task nothing caught',
}

/**
 * A report as the text of the file the writer saves (and can read before
 * sending), with their own note on what they were doing, if any.
 */
export function reportText(r: CrashReport, note = ''): string {
  const c = r.context
  const lines = [
    'Inkwell crash report',
    '====================',
    '',
    `What:      ${KIND_LABEL[r.kind]}${r.area ? ` (${r.area})` : ''}`,
    `Error:     ${r.name}: ${r.message}`,
    `When:      ${r.firstSeen}${r.count > 1 ? ` (${r.count} times, last ${r.lastSeen})` : ''}`,
    `Inkwell:   ${c.version} (${c.shell})`,
    `System:    ${c.system}`,
    `Skin:      ${c.skin}`,
    `View:      ${c.view}`,
  ]
  const trimmed = note.trim()
  if (trimmed) lines.push('', 'What I was doing', '----------------', trimmed)
  lines.push('', 'Stack', '-----', r.stack || '(none)')
  if (r.componentStack) lines.push('', 'Components', '----------', r.componentStack)
  lines.push('', 'Inkwell adds nothing from your projects to a report; only the error’s own message, cut short. Names in file paths, email addresses and anything like a key were removed.')
  return `${lines.join('\n')}\n`
}

/** Saved reports, skipping anything malformed. */
export function readCrashReports(v: unknown): CrashReport[] {
  if (!Array.isArray(v)) return []
  const str = (x: unknown) => typeof x === 'string'
  return v
    .filter((r): r is CrashReport => {
      if (!r || typeof r !== 'object') return false
      const o = r as Record<string, unknown>
      const c = o.context as Record<string, unknown> | undefined
      return (
        str(o.id) && ['render', 'error', 'promise'].includes(o.kind as string) && str(o.name) && str(o.message) && str(o.stack) &&
        str(o.firstSeen) && str(o.lastSeen) && typeof o.count === 'number' &&
        !!c && str(c.version) && str(c.shell) && str(c.system) && str(c.skin) && str(c.view)
      )
    })
    .slice(0, MAX_REPORTS)
}
