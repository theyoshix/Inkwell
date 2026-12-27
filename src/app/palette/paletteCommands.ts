/**
 * What the command palette (Ctrl+Shift+P) lists. Commands come from the
 * title bar's menus, built fresh each time the palette opens, so the palette
 * and the menus never drift apart: a new menu entry is a new palette command.
 * Places (chapters and codex entries) join in once something is typed; until
 * then only the ones the writer was at lately.
 */
import { entryLabel } from '@/domain/kinds'
import type { Project } from '@/domain/types'
import type { History, Place } from '@/features/navigation/history'
import type { SavedPrompt } from '@/features/savedPrompts/savedPrompts'
import { fuzzyFilter } from '@/lib/text/fuzzy'
import { flatEntries, type MenuEntry } from '@/ui/menu/menuStore'

/** One row in the palette. */
export interface PaletteCommand {
  /** Stable while the app runs: "View/Outline", "chapter:<id>", "entry:<id>". */
  id: string
  label: string
  /** Where it comes from: a menu's name, "Chapter", or a codex kind. */
  group: string
  /** Its shortcut, shown on the right. */
  keys?: string
  /** For toggles: whether it's on now. */
  checked?: boolean
  run: () => void
}

/** A menu as the palette reads it (see app/menuBar.ts). */
interface MenuSource {
  label: string
  entries: () => MenuEntry[]
}

/**
 * Clipboard commands act on the text field that had focus; the keyboard does
 * them better, and listing them would only crowd the palette.
 */
const LEFT_OUT = new Set(['Cut', 'Copy', 'Select all', 'Command palette…'])

/** Every enabled menu entry (those in submenus too) as a palette command, grouped by its menu. */
export function menuCommands(menus: readonly MenuSource[]): PaletteCommand[] {
  const out: PaletteCommand[] = []
  for (const menu of menus) {
    for (const entry of flatEntries(menu.entries())) {
      if (entry.kind === 'submenu' || entry.kind === 'separator' || entry.kind === 'heading') continue
      if (entry.disabled || LEFT_OUT.has(entry.label)) continue
      const label = entry.label.replace(/…$/, '')
      out.push({ id: `${menu.label}/${label}`, label, group: menu.label, keys: entry.keys, checked: entry.checked, run: entry.onSelect })
    }
  }
  return out
}

/** The writer's saved prompts, asked by name. */
export function promptCommands(prompts: readonly SavedPrompt[], ask: (prompt: SavedPrompt) => void): PaletteCommand[] {
  return prompts.map((p) => ({ id: `prompt:${p.id}`, label: p.name, group: 'Saved prompt', run: () => ask(p) }))
}

/** Chapters and codex entries to go to, with what opening each does. */
export function placeCommands(project: Project, open: { chapter: (id: string) => void; entry: (id: string) => void }): PaletteCommand[] {
  const chapters = project.chapterOrder.map((id, i) => ({
    id: `chapter:${id}`,
    label: project.chapters[id]?.title || `Chapter ${i + 1}`,
    group: `Chapter ${i + 1}`,
    run: () => open.chapter(id),
  }))
  const entries = Object.values(project.codex).map((e) => ({
    id: `entry:${e.id}`,
    label: entryLabel(project, e),
    group: e.kind[0].toUpperCase() + e.kind.slice(1),
    run: () => open.entry(e.id),
  }))
  return [...chapters, ...entries]
}

/** Most rows shown at once; typing narrows the rest. */
export const MAX_ROWS = 60

/** How many of the places been at lately are offered. */
const VISITED = 5

/** The chapters and entries the writer was at lately, newest first, without where they are now: ids for `filterPalette`. */
export function visitedIds(history: History): string[] {
  const idOf = (p: Place | null) => (p?.kind === 'chapter' ? `chapter:${p.chapterId}` : p?.kind === 'canvas' && p.entryId ? `entry:${p.entryId}` : null)
  const here = idOf(history.current)
  const ids = [...history.back].reverse().map(idOf).filter((id): id is string => id !== null && id !== here)
  return [...new Set(ids)].slice(0, VISITED)
}

/**
 * The rows for a query. Empty: what was used or visited lately (`recent`, in
 * its order), then the other commands.
 * Typed: commands and places together, best match first.
 */
export function filterPalette(query: string, commands: PaletteCommand[], places: PaletteCommand[], recent: readonly string[] = []): PaletteCommand[] {
  const q = query.trim()
  if (!q) {
    const all = new Map([...commands, ...places].map((c) => [c.id, c]))
    const lately = [...new Set(recent)].flatMap((id) => all.get(id) ?? [])
    return [...lately, ...commands.filter((c) => !lately.includes(c))].slice(0, MAX_ROWS)
  }
  return fuzzyFilter(q, [...commands, ...places], (c) => `${c.label} ${c.group}`).slice(0, MAX_ROWS)
}
