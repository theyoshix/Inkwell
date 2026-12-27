/**
 * Keyboard shortcuts: every rebindable command with its default keys, plus
 * the writer's overrides (preference `keybindings`). One source for the
 * global handler, menu and tooltip hints, and the Settings shortcut guide, so
 * a rebinding shows up everywhere at once.
 *
 * Combos are written "Ctrl+Shift+E": modifiers in the order Ctrl, Alt,
 * Shift, then one key (a letter or digit in upper case, or a key name such as
 * "Enter", "F7", "ArrowUp", ","). Cmd on a Mac counts as Ctrl.
 */

/** Where a command belongs in the shortcut guide. */
export type KeyGroup = 'Project' | 'Views' | 'Canvas' | 'Writing' | 'Search' | 'Lunaris' | 'App'

/** A rebindable command. */
export interface KeyCommand {
  id: CommandId
  label: string
  group: KeyGroup
  /** The default combo, or null for none. */
  defaultKeys: string | null
  /** When it works, if not everywhere ("Writing view"). */
  when?: string
}

/** Every rebindable command's id. */
export type CommandId =
  | 'project.new'
  | 'project.open'
  | 'project.save'
  | 'project.export'
  | 'view.toggleWrite'
  | 'view.outline'
  | 'view.timeline'
  | 'view.grid'
  | 'view.ideas'
  | 'view.layout'
  | 'view.read'
  | 'view.split'
  | 'nav.quickJump'
  | 'panel.toggle'
  | 'panel.codex'
  | 'nav.prevChapter'
  | 'nav.nextChapter'
  | 'nav.back'
  | 'nav.forward'
  | 'tabs.next'
  | 'tabs.prev'
  | 'tabs.close'
  | 'canvas.rename'
  | 'write.focus'
  | 'write.typewriter'
  | 'write.comment'
  | 'write.sceneBreak'
  | 'write.note'
  | 'write.readAloud'
  | 'write.cutPassage'
  | 'write.thesaurus'
  | 'search.find'
  | 'search.replace'
  | 'search.project'
  | 'search.projectReplace'
  | 'lunaris.proofread'
  | 'lunaris.togglePanel'
  | 'app.palette'
  | 'app.settings'
  | 'app.shortcuts'
  | 'focus.nextArea'
  | 'focus.prevArea'

/** The rebindable commands, in guide order. */
export const KEY_COMMANDS: readonly KeyCommand[] = [
  { id: 'project.new', label: 'New project', group: 'Project', defaultKeys: 'Ctrl+N' },
  { id: 'project.open', label: 'Open project', group: 'Project', defaultKeys: 'Ctrl+O' },
  { id: 'project.save', label: 'Save', group: 'Project', defaultKeys: 'Ctrl+S' },
  { id: 'project.export', label: 'Export', group: 'Project', defaultKeys: 'Ctrl+Shift+E' },
  { id: 'view.toggleWrite', label: 'Switch between canvas and writing', group: 'Views', defaultKeys: 'Ctrl+E' },
  { id: 'view.outline', label: 'Outline', group: 'Views', defaultKeys: 'Ctrl+Shift+O' },
  { id: 'view.timeline', label: 'Timeline', group: 'Views', defaultKeys: 'Ctrl+Shift+L' },
  { id: 'view.grid', label: 'Plot grid', group: 'Views', defaultKeys: 'Ctrl+Shift+G' },
  { id: 'view.ideas', label: 'Ideas board', group: 'Views', defaultKeys: 'Ctrl+Shift+D' },
  { id: 'view.layout', label: 'Layout: the finished pages', group: 'Views', defaultKeys: 'Ctrl+Alt+L' },
  { id: 'view.read', label: 'Read the manuscript', group: 'Views', defaultKeys: 'Ctrl+Shift+U' },
  { id: 'view.split', label: 'Split view: another chapter or the notes beside the page', group: 'Views', defaultKeys: 'Ctrl+Alt+B', when: 'Writing view' },
  { id: 'nav.quickJump', label: 'Find a chapter, note or passage', group: 'Views', defaultKeys: 'Ctrl+K' },
  { id: 'panel.toggle', label: 'Show or hide the left panel', group: 'Views', defaultKeys: 'Ctrl+\\' },
  { id: 'panel.codex', label: 'Codex: characters, places and the rest', group: 'Views', defaultKeys: 'Ctrl+Shift+K' },
  { id: 'nav.prevChapter', label: 'Previous chapter', group: 'Views', defaultKeys: 'Alt+ArrowUp' },
  { id: 'nav.nextChapter', label: 'Next chapter', group: 'Views', defaultKeys: 'Alt+ArrowDown' },
  { id: 'nav.back', label: 'Back to where you were', group: 'Views', defaultKeys: 'Alt+ArrowLeft' },
  { id: 'nav.forward', label: 'Forward again', group: 'Views', defaultKeys: 'Alt+ArrowRight' },
  { id: 'tabs.next', label: 'Next chapter tab', group: 'Views', defaultKeys: 'Ctrl+PageDown', when: 'Writing view' },
  { id: 'tabs.prev', label: 'Previous chapter tab', group: 'Views', defaultKeys: 'Ctrl+PageUp', when: 'Writing view' },
  { id: 'tabs.close', label: 'Close the chapter tab', group: 'Views', defaultKeys: 'Ctrl+W', when: 'Writing view' },
  { id: 'canvas.rename', label: 'Rename the selected card', group: 'Canvas', defaultKeys: 'F2', when: 'Canvas' },
  { id: 'write.focus', label: 'Focus mode', group: 'Writing', defaultKeys: 'Ctrl+Shift+Enter', when: 'Writing view' },
  { id: 'write.typewriter', label: 'Typewriter mode', group: 'Writing', defaultKeys: 'Ctrl+Shift+T', when: 'Writing view' },
  { id: 'write.comment', label: 'Comment on the selection', group: 'Writing', defaultKeys: 'Ctrl+Alt+M', when: 'Writing view, reading' },
  { id: 'write.sceneBreak', label: 'Insert a scene break', group: 'Writing', defaultKeys: 'Ctrl+Alt+Enter', when: 'Writing view' },
  { id: 'write.note', label: 'Add a note (footnote or endnote)', group: 'Writing', defaultKeys: 'Ctrl+Alt+F', when: 'Writing view' },
  { id: 'write.readAloud', label: 'Read aloud, or pause', group: 'Writing', defaultKeys: 'Ctrl+Alt+R', when: 'Writing view' },
  { id: 'write.cutPassage', label: 'Move the selection to the cuttings', group: 'Writing', defaultKeys: 'Ctrl+Alt+X', when: 'Writing view' },
  { id: 'write.thesaurus', label: 'Thesaurus: other words for the one at the cursor', group: 'Writing', defaultKeys: 'Shift+F7', when: 'Writing view' },
  { id: 'search.find', label: 'Find in the chapter, or cards on the canvas', group: 'Search', defaultKeys: 'Ctrl+F', when: 'Writing view, canvas' },
  { id: 'search.replace', label: 'Find and replace in chapter', group: 'Search', defaultKeys: 'Ctrl+H', when: 'Writing view' },
  { id: 'search.project', label: 'Search the project', group: 'Search', defaultKeys: 'Ctrl+Shift+F' },
  { id: 'search.projectReplace', label: 'Search and replace in the project', group: 'Search', defaultKeys: 'Ctrl+Shift+H' },
  { id: 'lunaris.proofread', label: 'Proofread the selection (or chapter)', group: 'Lunaris', defaultKeys: 'F7', when: 'Writing view' },
  { id: 'lunaris.togglePanel', label: 'Show or hide your companion', group: 'Lunaris', defaultKeys: 'Ctrl+L' },
  { id: 'app.palette', label: 'Command palette', group: 'App', defaultKeys: 'Ctrl+Shift+P' },
  { id: 'app.settings', label: 'Settings', group: 'App', defaultKeys: 'Ctrl+,' },
  { id: 'app.shortcuts', label: 'Keyboard shortcuts', group: 'App', defaultKeys: 'Ctrl+/' },
  { id: 'focus.nextArea', label: 'Next area (menus, rail, chapters, page, panels, companion)', group: 'App', defaultKeys: 'F6' },
  { id: 'focus.prevArea', label: 'Previous area', group: 'App', defaultKeys: 'Shift+F6' },
]

const byId = new Map(KEY_COMMANDS.map((c) => [c.id, c]))

/** A command's definition. */
export function keyCommand(id: CommandId): KeyCommand {
  return byId.get(id)!
}

/** Shortcuts that belong to the editor or the system: shown in the guide, not rebindable. */
export const FIXED_KEYS: readonly { keys: string; label: string; group: string }[] = [
  { keys: 'Ctrl+Z', label: 'Undo', group: 'Editing' },
  { keys: 'Ctrl+Y', label: 'Redo (also Ctrl+Shift+Z)', group: 'Editing' },
  { keys: 'Ctrl+B', label: 'Bold', group: 'Editing' },
  { keys: 'Ctrl+I', label: 'Italic', group: 'Editing' },
  { keys: 'Ctrl+Shift+S', label: 'Strikethrough', group: 'Editing' },
  { keys: 'Ctrl+Alt+1', label: 'Heading (1 to 3)', group: 'Editing' },
  { keys: 'Ctrl+Shift+8', label: 'Bulleted list', group: 'Editing' },
  { keys: 'Ctrl+Shift+7', label: 'Numbered list', group: 'Editing' },
  { keys: 'Ctrl+Shift+B', label: 'Quote', group: 'Editing' },
  { keys: 'Escape', label: 'Leave focus mode, close a menu, bar or dialog', group: 'Everywhere' },
  { keys: 'Alt+F4', label: 'Exit', group: 'Everywhere' },
]

/**
 * Moving around the canvas (see features/canvas/cameraKeys.ts): plain keys,
 * so they can't be rebound; Settings turns them off (preference `canvasKeys`).
 */
export const CAMERA_KEYS: readonly { keys: string[]; label: string }[] = [
  { keys: ['W', 'A', 'S', 'D'], label: 'Move around (or the arrow keys)' },
  { keys: ['Shift'], label: 'Hold to move or zoom faster' },
  { keys: ['Q', 'E'], label: 'Zoom out and in' },
]

/**
 * A combo with no Ctrl or Alt (other than F1-F12) would fire while the writer
 * types, and swallow the key: such combos can't be bound.
 */
export function needsModifier(combo: string): boolean {
  const parts = combo.split('+')
  const key = parts.at(-1) === '' ? '+' : parts.at(-1)!
  return !parts.includes('Ctrl') && !parts.includes('Alt') && !/^F\d{1,2}$/.test(key)
}

/** The title bar's menus open with these (see app/menuBar.ts). */
const MENU_KEYS: Record<string, string> = { 'Alt+F': 'File menu', 'Alt+E': 'Edit menu', 'Alt+V': 'View menu', 'Alt+S': 'Story menu', 'Alt+H': 'Help menu' }

/** Combos the system or editor already uses; binding one is allowed but warned about. */
const TAKEN: Record<string, string> = {
  'Ctrl+C': 'Copy',
  'Ctrl+X': 'Cut',
  'Ctrl+V': 'Paste',
  'Ctrl+A': 'Select all',
  'Alt+F4': 'Exit',
  'Escape': 'Close / leave',
  'Enter': 'New paragraph',
  'Tab': 'Move focus',
  ...Object.fromEntries(FIXED_KEYS.map((f) => [f.keys, f.label])),
  ...MENU_KEYS,
}

/** What the editor or system does with a combo already, if anything. */
export function takenBy(combo: string): string | undefined {
  return TAKEN[combo]
}

const MODIFIER_KEYS = new Set(['Control', 'Shift', 'Alt', 'Meta', 'AltGraph', 'CapsLock', 'OS'])

/**
 * The combo a key press makes, or null for a lone modifier. Letters come from
 * the key itself (so they follow the keyboard layout); digits from the key's
 * position, because Shift turns them into symbols.
 */
export function comboFromEvent(e: Pick<KeyboardEvent, 'key' | 'code' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey'>): string | null {
  if (MODIFIER_KEYS.has(e.key)) return null
  let key = e.key
  if (/^Digit\d$/.test(e.code)) key = e.code.slice(5)
  else if (/^Numpad\d$/.test(e.code)) key = e.code.slice(6)
  else if (key.length === 1) key = key === ' ' ? 'Space' : key.toUpperCase()
  else if (key === 'Esc') key = 'Escape'
  const mods = [e.ctrlKey || e.metaKey ? 'Ctrl' : '', e.altKey ? 'Alt' : '', e.shiftKey ? 'Shift' : ''].filter(Boolean)
  return [...mods, key].join('+')
}

/** Writes a combo the standard way ("shift+ctrl+e" → "Ctrl+Shift+E"). */
export function normalizeCombo(combo: string): string {
  const parts = combo.split('+')
  // A literal "+" key leaves an empty last part ("Ctrl++").
  const key = parts.at(-1) === '' ? '+' : parts.pop()!
  const mods = new Set(parts.filter(Boolean).map((m) => m.toLowerCase()))
  const out = [mods.has('ctrl') || mods.has('cmd') || mods.has('meta') ? 'Ctrl' : '', mods.has('alt') ? 'Alt' : '', mods.has('shift') ? 'Shift' : ''].filter(Boolean)
  return [...out, key.length === 1 ? key.toUpperCase() : key[0].toUpperCase() + key.slice(1)].join('+')
}

const KEY_NAMES: Record<string, string> = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Escape: 'Esc', Space: 'Space' }

/** A combo for people: "Alt+ArrowUp" → "Alt+↑". */
export function formatCombo(combo: string): string {
  const parts = combo.split('+')
  const key = parts.at(-1) === '' ? '+' : parts.pop()!
  return [...parts.filter(Boolean), KEY_NAMES[key] ?? key].join('+')
}

/** The writer's overrides: a combo, or null to leave the command unbound. */
export type KeyOverrides = Partial<Record<CommandId, string | null>>

/** Each command's combo after the writer's overrides (null = unbound). */
export function effectiveBindings(overrides: KeyOverrides): Record<CommandId, string | null> {
  const out = {} as Record<CommandId, string | null>
  for (const c of KEY_COMMANDS) out[c.id] = c.id in overrides ? (overrides[c.id] ?? null) : c.defaultKeys
  return out
}

/** The command a combo runs, if any. */
export function commandForCombo(combo: string, bindings: Record<CommandId, string | null>): CommandId | undefined {
  return KEY_COMMANDS.find((c) => bindings[c.id] === combo)?.id
}

/** Other commands already on `combo`, which binding it to `id` would take it from. */
export function conflictsFor(id: CommandId, combo: string, bindings: Record<CommandId, string | null>): CommandId[] {
  return KEY_COMMANDS.filter((c) => c.id !== id && bindings[c.id] === combo).map((c) => c.id)
}

/** Saved overrides, keeping only known commands with a combo string or null. */
export function readOverrides(v: unknown): KeyOverrides {
  if (!v || typeof v !== 'object') return {}
  const out: KeyOverrides = {}
  for (const [k, combo] of Object.entries(v)) {
    if (!byId.has(k as CommandId)) continue
    if (combo === null) out[k as CommandId] = null
    else if (typeof combo === 'string' && combo.length > 0 && combo.length < 40) out[k as CommandId] = normalizeCombo(combo)
  }
  return out
}
