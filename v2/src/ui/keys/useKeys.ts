import { usePrefsStore } from '../prefs/prefsStore'
import { effectiveBindings, formatCombo, type CommandId } from './keymap'

/** A command's current combo, raw ("Alt+ArrowUp"), or null if unbound. Not reactive. */
export function bindingFor(id: CommandId): string | null {
  return effectiveBindings(usePrefsStore.getState().keybindings)[id]
}

/** A command's current shortcut for hints ("Alt+↑"), or undefined if unbound. Not reactive: for menus built on open. */
export function keysFor(id: CommandId): string | undefined {
  const combo = bindingFor(id)
  return combo ? formatCombo(combo) : undefined
}

/** A command's current shortcut for hints, kept up to date as the writer rebinds. */
export function useKeys(id: CommandId): string | undefined {
  const overrides = usePrefsStore((s) => s.keybindings)
  const combo = effectiveBindings(overrides)[id]
  return combo ? formatCombo(combo) : undefined
}
