/**
 * Chapter tabs, worked out without React or stores: which chapters have a
 * tab, in what order, and which one comes next. A chapter gets a tab when
 * it's opened; the strip keeps at most `MAX_TABS`, dropping the one used
 * longest ago.
 */
import type { Id } from '@/domain/types'

/** The most tabs the strip keeps. */
export const MAX_TABS = 8

/** The open tabs, in strip order, and the same chapters from most to least recently used. */
export interface TabsState {
  tabs: Id[]
  recent: Id[]
}

/** No tabs. */
export const NO_TABS: TabsState = { tabs: [], recent: [] }

/**
 * The tabs after opening `id`. A new tab goes right after the one that was
 * active (`from`), or at the end. Past `max`, the least recently used tab
 * other than the new one is dropped.
 */
export function openTab(state: TabsState, id: Id, from: Id | null, max = MAX_TABS): TabsState {
  const recent = [id, ...state.recent.filter((t) => t !== id)]
  let tabs = state.tabs
  if (!tabs.includes(id)) {
    const at = from ? tabs.indexOf(from) : -1
    tabs = at === -1 ? [...tabs, id] : [...tabs.slice(0, at + 1), id, ...tabs.slice(at + 1)]
  }
  while (tabs.length > max) {
    const drop = recent.findLast((t) => t !== id && tabs.includes(t)) ?? tabs.find((t) => t !== id)!
    tabs = tabs.filter((t) => t !== drop)
  }
  return { tabs, recent: recent.filter((t) => tabs.includes(t)) }
}

/**
 * The tabs after closing `ids`, and the chapter to show if the active one
 * was among them: the nearest tab to its right, else to its left (null when
 * nothing is left, or the active tab stays).
 */
export function closeTabs(state: TabsState, ids: Id[], active: Id | null): TabsState & { show: Id | null } {
  const gone = new Set(ids)
  const tabs = state.tabs.filter((t) => !gone.has(t))
  let show: Id | null = null
  if (active && gone.has(active)) {
    const at = state.tabs.indexOf(active)
    show = state.tabs.slice(at + 1).find((t) => !gone.has(t)) ?? state.tabs.slice(0, Math.max(at, 0)).findLast((t) => !gone.has(t)) ?? null
  }
  return { tabs, recent: state.recent.filter((t) => !gone.has(t)), show }
}

/** The tab `step` places from `active`, wrapping round the ends; null with fewer than two tabs. */
export function stepTab(tabs: Id[], active: Id | null, step: number): Id | null {
  if (tabs.length < 2) return null
  const at = active ? tabs.indexOf(active) : -1
  if (at === -1) return tabs[0]
  return tabs[(((at + step) % tabs.length) + tabs.length) % tabs.length]
}

/** Only the tabs whose chapters still exist. */
export function keepExisting(state: TabsState, exists: (id: Id) => boolean): TabsState {
  if (state.tabs.every(exists)) return state
  return { tabs: state.tabs.filter(exists), recent: state.recent.filter(exists) }
}
