/**
 * What the background field reacts to, read straight from the DOM: where the
 * three main panels are, which one holds focus, and where the text caret is.
 * Plain functions (no React), so reading them costs no re-renders.
 */
import type { PanelRect } from './field'

/** CSS selectors for field panels 0..2: binder (or project search), workspace, Lunaris. */
export const PANEL_SELECTORS = ['.binder, .search-panel, .research-panel, .cuttings-panel, .codex-panel', '.workspace', '.ai-panel'] as const

/** Field panel index for Lunaris (her hue and mood reactions center on it). */
export const LUNARIS_PANEL = 2

/** The panels' screen rectangles (null where a panel isn't showing). */
export function readPanels(doc: Pick<Document, 'querySelector'> = document): (PanelRect | null)[] {
  return PANEL_SELECTORS.map((sel) => {
    const el = doc.querySelector(sel)
    if (!el) return null
    const r = el.getBoundingClientRect()
    return r.width > 0 && r.height > 0 ? { x: r.left, y: r.top, w: r.width, h: r.height } : null
  })
}

/** Which panel contains `el` (normally document.activeElement), or -1. */
export function panelIndexOf(el: Element | null): number {
  if (!el) return -1
  return PANEL_SELECTORS.findIndex((sel) => el.closest(sel) !== null)
}

/** Where the text caret is on screen, or null if there's no visible caret. */
export function caretPoint(): { x: number; y: number } | null {
  const sel = window.getSelection()
  if (!sel || sel.rangeCount === 0) return null
  const range = sel.getRangeAt(0)
  const rect = range.getClientRects()[0] ?? range.getBoundingClientRect()
  if (!rect || (rect.width === 0 && rect.height === 0 && rect.x === 0 && rect.y === 0)) return null
  return { x: rect.left, y: rect.top + rect.height / 2 }
}

/** Keys that type something (or delete), as opposed to navigation and shortcuts. */
export function isTypingKey(e: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey'>): boolean {
  if (e.ctrlKey || e.metaKey || e.altKey) return false
  return e.key.length === 1 || e.key === 'Enter' || e.key === 'Backspace' || e.key === 'Delete'
}
