import type { MouseEvent as ReactMouseEvent, ReactNode } from 'react'
import { create } from 'zustand'

/**
 * Themed menus: right-click context menus, the app menu, and <Select> popups
 * all render through one MenuLayer. The native context menu is never shown.
 */
/** One row in a menu: an action, a separator, or a small section heading. */
export type MenuEntry =
  | {
      kind?: 'item'
      label: string
      /** Shortcut hint shown on the right, e.g. "Ctrl+K". */
      keys?: string
      /** A glyph or small element before the label (a kind's color swatch, say). */
      icon?: ReactNode
      /** Shows a check mark (toggles, radio-style choices). */
      checked?: boolean
      disabled?: boolean
      danger?: boolean
      onSelect: () => void
    }
  | { kind: 'separator' }
  | { kind: 'heading'; label: string }
  /** A line that opens more lines beside it. For the menu bar's longer menus; right-click menus stay flat. */
  | Submenu

/** A named group of entries that opens beside its line. */
export interface Submenu {
  kind: 'submenu'
  label: string
  icon?: ReactNode
  entries: MenuEntry[]
}

/** Just the clickable entries of MenuEntry. */
export type MenuItem = Extract<MenuEntry, { onSelect: () => void }>

/** Where a menu opens: at the pointer (context menus) or under an element (buttons, selects). */
export type MenuAnchor =
  | { type: 'point'; x: number; y: number }
  /** Drop below (or above) an element, e.g. a button or select. */
  | { type: 'rect'; rect: DOMRect; matchWidth?: boolean }

interface MenuState {
  open: {
    anchor: MenuAnchor
    entries: MenuEntry[]
    returnFocus: Element | null
    /** Element that opened the menu; clicking it again closes the menu. */
    owner?: Element
  } | null
  /** Open a menu. `owner` toggles it (opening again closes it); focus returns to `returnFocus`, else the owner, else what had focus. */
  show: (anchor: MenuAnchor, entries: MenuEntry[], owner?: Element, returnFocus?: Element | null) => void
  close: () => void
}

/** The open menu, if any. Only one menu is open at a time. */
export const useMenuStore = create<MenuState>()((set, get) => ({
  open: null,
  show: (anchor, entries, owner, returnFocus) => {
    if (owner && get().open?.owner === owner) return set({ open: null })
    const visible = tidy(entries)
    if (visible.length === 0) return
    set({ open: { anchor, entries: visible, returnFocus: returnFocus ?? owner ?? document.activeElement, owner } })
  },
  close: () => set({ open: null }),
}))

/** Every entry, those in submenus too, as one list (the command palette's). */
export function flatEntries(entries: readonly MenuEntry[]): MenuEntry[] {
  return entries.flatMap((e) => (e.kind === 'submenu' ? flatEntries(e.entries) : [e]))
}

/** Drop leading, trailing and doubled separators (handy when sections are conditional). */
function tidy(entries: MenuEntry[]): MenuEntry[] {
  const out: MenuEntry[] = []
  for (const e of entries) {
    if (e.kind === 'separator' && (out.length === 0 || out[out.length - 1].kind === 'separator')) continue
    out.push(e)
  }
  while (out.length && out[out.length - 1].kind === 'separator') out.pop()
  return out
}

/**
 * Where a context menu opens: at the pointer, or, opened from the keyboard
 * (the context menu key, Shift+F10), under what has focus. A right-click is
 * always over the element it lands on; a point that isn't (often 0,0) came
 * from the keyboard.
 */
export function contextMenuAnchor(point: { x: number; y: number }, target: Element | null): MenuAnchor {
  const rect = target?.getBoundingClientRect()
  if (!rect || (rect.width === 0 && rect.height === 0)) return { type: 'point', ...point }
  const inside = point.x >= rect.left && point.x <= rect.right && point.y >= rect.top && point.y <= rect.bottom
  return inside ? { type: 'point', ...point } : { type: 'rect', rect }
}

/**
 * Open a themed menu at the pointer (or under the focused element, from the
 * keyboard) and suppress the native one.
 * @example <li onContextMenu={(e) => openContextMenu(e, [{ label: 'Rename', onSelect }])} />
 */
export function openContextMenu(e: ReactMouseEvent | MouseEvent, entries: MenuEntry[]) {
  e.preventDefault()
  e.stopPropagation()
  useMenuStore.getState().show(contextMenuAnchor({ x: e.clientX, y: e.clientY }, e.target instanceof Element ? e.target : null), entries)
}

/**
 * Open a menu under an element (menu buttons, selects). Calling it again for
 * the same element closes the menu.
 * @param matchWidth - Make the menu at least as wide as the element.
 */
export function openMenuBelow(el: Element, entries: MenuEntry[], matchWidth = false) {
  useMenuStore.getState().show({ type: 'rect', rect: el.getBoundingClientRect(), matchWidth }, entries, el)
}

/**
 * Open a menu at a screen point. For menus whose entries arrive asynchronously:
 * call `e.preventDefault()` in the handler, build the entries, then call this.
 */
export function openMenuAt(x: number, y: number, entries: MenuEntry[]) {
  useMenuStore.getState().show({ type: 'point', x, y }, entries)
}

// ---------------------------------------------------------------------------
// Contributions: let one feature add entries to another feature's menu
// without importing it (e.g. Lunaris actions and spelling suggestions in the
// editor's context menu).

type Contributor<C> = (ctx: C) => MenuEntry[] | Promise<MenuEntry[]>

/** Where contributed entries go: above the owner's own entries, or below them (default). */
export type ContributionPlacement = 'top' | 'bottom'

interface Registration {
  fn: Contributor<never>
  placement: ContributionPlacement
  key?: string
}
const contributors = new Map<string, Registration[]>()

/**
 * Add entries to a named menu slot owned by another feature.
 *
 * @param slot - e.g. `'editor'` (manuscript right-click menu).
 * @param fn - Builds entries from the slot's context each time the menu opens.
 *   May be async (e.g. spelling suggestions); return `[]` to add nothing.
 * @param placement - `'top'` puts the group above the owner's entries.
 * @param key - Names the contribution. Registering the same key again replaces
 *   it instead of adding a second copy, so a module that runs twice (hot reload
 *   during development) never duplicates its menu section. Give every
 *   module-level contribution one.
 * @returns An unregister function.
 */
export function contributeToMenu<C>(slot: string, fn: Contributor<C>, placement: ContributionPlacement = 'bottom', key?: string): () => void {
  const reg: Registration = { fn: fn as Contributor<never>, placement, key }
  const current = contributors.get(slot) ?? []
  const at = key ? current.findIndex((r) => r.key === key) : -1
  // Replace in place, so the section keeps its position among the others.
  contributors.set(slot, at === -1 ? [...current, reg] : current.map((r, i) => (i === at ? reg : r)))
  return () => contributors.set(slot, (contributors.get(slot) ?? []).filter((r) => r !== reg))
}

/**
 * Collect every contribution for a slot. The menu's owner calls this while
 * building its menu and places `top` before and `bottom` after its own entries.
 * Each group is separated; a contributor that throws or takes longer than
 * `timeoutMs` is left out rather than holding the menu up.
 */
export async function collectMenuContributions<C>(
  slot: string,
  ctx: C,
  timeoutMs = 800,
): Promise<{ top: MenuEntry[]; bottom: MenuEntry[] }> {
  const regs = contributors.get(slot) ?? []
  const groups = await Promise.all(
    regs.map(async (r) => {
      try {
        const timeout = new Promise<MenuEntry[]>((resolve) => setTimeout(() => resolve([]), timeoutMs))
        return await Promise.race([Promise.resolve((r.fn as Contributor<C>)(ctx)), timeout])
      } catch {
        return []
      }
    }),
  )
  const top: MenuEntry[] = []
  const bottom: MenuEntry[] = []
  groups.forEach((entries, i) => {
    if (!entries.length) return
    const target = regs[i].placement === 'top' ? top : bottom
    target.push({ kind: 'separator' }, ...entries)
  })
  return { top, bottom }
}
