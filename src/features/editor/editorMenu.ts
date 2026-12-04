import type { Editor } from '@tiptap/react'

/** Name of the manuscript's right-click menu slot, for `contributeToMenu`. */
export const EDITOR_MENU_SLOT = 'editor'

/**
 * What contributors to the manuscript's right-click menu receive.
 * Features use it to decide what to offer (e.g. spelling fixes for the word
 * under the pointer, Lunaris actions for the selection).
 */
export interface EditorMenuContext {
  /** The live editor. Re-check positions before editing; the doc may have changed. */
  editor: Editor
  /** Selected plain text, or '' if nothing is selected. */
  selection: string
  /** Document position under the pointer, or null if it's outside the text. */
  pos: number | null
}
