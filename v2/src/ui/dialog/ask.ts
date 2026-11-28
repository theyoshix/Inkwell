import { create } from 'zustand'

/**
 * Themed replacements for window.prompt / window.confirm, which show OS
 * chrome. `await askText(...)` resolves to the text, or null if cancelled.
 */
/** A pending ask, with the promise resolver that answers it. */
export type AskRequest = { id: number } & (
  | { kind: 'text'; title: string; label?: string; initial?: string; placeholder?: string; confirmLabel?: string; resolve: (v: string | null) => void }
  | { kind: 'confirm'; title: string; message: string; confirmLabel?: string; danger?: boolean; resolve: (v: boolean) => void }
)

let seq = 0
/** The pending ask request, if any. Rendered by AskLayer. */
export const useAskStore = create<{ request: AskRequest | null }>()(() => ({ request: null }))

/**
 * Themed `prompt()`. Resolves to the trimmed text, or null if cancelled or empty.
 *
 * @example const name = await askText({ title: 'Add field', label: 'Field name' })
 */
export function askText(opts: { title: string; label?: string; initial?: string; placeholder?: string; confirmLabel?: string }) {
  return new Promise<string | null>((resolve) => useAskStore.setState({ request: { id: ++seq, kind: 'text', ...opts, resolve } }))
}

/** Themed `confirm()`. Resolves true if confirmed. Set `danger` for destructive actions. */
export function askConfirm(opts: { title: string; message: string; confirmLabel?: string; danger?: boolean }) {
  return new Promise<boolean>((resolve) => useAskStore.setState({ request: { id: ++seq, kind: 'confirm', ...opts, resolve } }))
}
