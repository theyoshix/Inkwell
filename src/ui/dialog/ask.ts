import { create } from 'zustand'
import { usePrefsStore } from '../prefs/prefsStore'

/**
 * Themed replacements for window.prompt / confirm / alert, which show OS
 * chrome. `await askText(...)` resolves to the text, or null if cancelled.
 */

/** Options shared by askConfirm and showMessage. */
export interface ConfirmOptions {
  title: string
  message: string
  /** Optional bullet list under the message (e.g. warnings). */
  details?: string[]
  confirmLabel?: string
  /** Cancel button text; `null` hides it (message-only dialog). Default "Cancel". */
  cancelLabel?: string | null
  /** Style the confirm button as destructive. */
  danger?: boolean
}

/** A pending ask, with the promise resolver that answers it. */
export type AskRequest = { id: number } & (
  | { kind: 'text'; title: string; label?: string; initial?: string; placeholder?: string; confirmLabel?: string; resolve: (v: string | null) => void }
  | ({ kind: 'confirm'; resolve: (v: boolean) => void } & ConfirmOptions)
)

let seq = 0
/** The pending ask request, if any. Rendered by AskLayer; `hosted` while it's mounted. */
export const useAskStore = create<{ request: AskRequest | null; hosted?: boolean }>()(() => ({ request: null }))

/** Whether an ask can be shown now (false when the app has crashed and AskLayer is gone). */
export const canAsk = () => !!useAskStore.getState().hosted

/**
 * Themed `prompt()`. Resolves to the trimmed text, or null if cancelled or empty.
 *
 * @example const name = await askText({ title: 'Add field', label: 'Field name' })
 */
export function askText(opts: { title: string; label?: string; initial?: string; placeholder?: string; confirmLabel?: string }) {
  return new Promise<string | null>((resolve) => useAskStore.setState({ request: { id: ++seq, kind: 'text', ...opts, resolve } }))
}

/** Themed `confirm()`. Resolves true if confirmed. Set `danger` for destructive actions. */
export function askConfirm(opts: ConfirmOptions) {
  return new Promise<boolean>((resolve) => useAskStore.setState({ request: { id: ++seq, kind: 'confirm', ...opts, resolve } }))
}

/**
 * Confirm a delete that undo can bring back (a chapter, an entry, a note).
 * Asks like `askConfirm`, unless the writer turned "Ask before deleting" off
 * in Settings (preference `confirmDeletes`), when it says yes at once.
 * Deletes undo can't reverse (snapshots, companions) use `askConfirm`.
 */
export function askDelete(opts: ConfirmOptions): Promise<boolean> {
  if (!usePrefsStore.getState().confirmDeletes) return Promise.resolve(true)
  return askConfirm({ ...opts, message: `${opts.message} Ctrl+Z brings it back.` })
}

/** Themed `alert()`: a message with a single OK button. Resolves when dismissed. */
export async function showMessage(opts: { title: string; message: string; details?: string[] }): Promise<void> {
  await askConfirm({ ...opts, confirmLabel: 'OK', cancelLabel: null })
}
