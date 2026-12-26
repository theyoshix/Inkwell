/**
 * What the command palette (Ctrl+Shift+P) lists. Commands come from the
 * title bar's menus, built fresh each time the palette opens, so the palette
 * and the menus never drift apart: a new menu entry is a new palette command.
 * Places (chapters and codex entries) join in once something is typed.
 */
import { entryLabel } from '@/domain/kinds'
import type { Project } from '@/domain/types'
import type { SavedPrompt } from '@/features/savedPrompts/savedPrompts'
import { fuzzyFilter } from '@/lib/text/fuzzy'
import type { MenuEntry } from '@/ui'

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

/** Every enabled menu entry as a palette command, grouped by its menu. */
export function menuCommands(menus: readonly MenuSource[]): PaletteCommand[] {
  const out: PaletteCommand[] = []
  for (const menu of menus) {
    for (const entry of menu.entries()) {
      if (entry.kind === 'separator' || entry.kind === 'heading') continue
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

/**
 * The rows for a query. Empty: the commands, the ones used lately first.
 * Typed: commands and places together, best match first.
 */
export function filterPalette(query: string, commands: PaletteCommand[], places: PaletteCommand[], recent: readonly string[] = []): PaletteCommand[] {
  const q = query.trim()
  if (!q) {
    const rank = (c: PaletteCommand) => {
      const i = recent.indexOf(c.id)
      return i === -1 ? recent.length : i
    }
    // A stable sort keeps the menus' own order after the recent ones.
    return [...commands].sort((a, b) => rank(a) - rank(b)).slice(0, MAX_ROWS)
  }
  return fuzzyFilter(q, [...commands, ...places], (c) => `${c.label} ${c.group}`).slice(0, MAX_ROWS)
}
