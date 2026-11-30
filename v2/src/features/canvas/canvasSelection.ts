/**
 * Select all on the canvas (Ctrl+A): the canvas registers how, and the
 * app's hotkeys call it when no text field has focus, so Ctrl+A selects cards
 * there instead of every bit of text in the window.
 */
let selectAllHandler: (() => void) | null = null

/** The canvas registers how to select all its cards (null when it unmounts). */
export function setSelectAllHandler(fn: (() => void) | null): void {
  selectAllHandler = fn
}

/** Select every card on the canvas. False when the canvas isn't showing. */
export function selectAllCards(): boolean {
  if (!selectAllHandler) return false
  selectAllHandler()
  return true
}
