import { readClipboardText } from '@/lib/platform/clipboard'
import type { MenuEntry } from './menu/menuStore'

/**
 * Cut / Copy / Paste / Select all for any text field, so right-clicking an
 * input never falls back to the native menu.
 *
 * Commands run after the menu has handed focus back to the field.
 * execCommand is deprecated but is still the only way to cut/paste *into the
 * undo history* of inputs and contenteditable (ProseMirror included).
 */
/** Does the field (or the page, for non-inputs) have selected text? */
export function hasTextSelection(target: Element | null): boolean {
  if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
    return target.selectionStart !== target.selectionEnd
  }
  const sel = window.getSelection()
  return !!sel && !sel.isCollapsed
}

/** Is `target` a text field the user can type in (input, textarea, contenteditable)? */
export function isEditable(target: Element | null): boolean {
  if (!target) return false
  if (target instanceof HTMLTextAreaElement) return !target.readOnly && !target.disabled
  if (target instanceof HTMLInputElement) {
    return !target.readOnly && !target.disabled && !['checkbox', 'radio', 'button', 'submit', 'range', 'color', 'file'].includes(target.type)
  }
  return target instanceof HTMLElement && target.isContentEditable
}

/** Paste plain text at the caret of the focused field (native clipboard in the desktop app). */
async function paste() {
  const text = await readClipboardText()
  if (text) document.execCommand('insertText', false, text)
}

/**
 * Cut / Copy / Paste / Select all entries for a text field. Cut and Paste
 * are omitted for read-only targets; Cut and Copy are disabled with no selection.
 */
export function textEditEntries(target: Element | null): MenuEntry[] {
  const editable = isEditable(target)
  const selected = hasTextSelection(target)
  return [
    ...(editable ? [{ label: 'Cut', keys: 'Ctrl+X', disabled: !selected, onSelect: () => document.execCommand('cut') }] : []),
    { label: 'Copy', keys: 'Ctrl+C', disabled: !selected, onSelect: () => document.execCommand('copy') },
    ...(editable ? [{ label: 'Paste', keys: 'Ctrl+V', onSelect: () => void paste() }] : []),
    { kind: 'separator' },
    { label: 'Select all', keys: 'Ctrl+A', onSelect: () => document.execCommand('selectAll') },
  ]
}
