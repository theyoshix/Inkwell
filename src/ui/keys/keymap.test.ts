import { describe, expect, it } from 'vitest'
import { comboFromEvent, commandForCombo, conflictsFor, effectiveBindings, formatCombo, KEY_COMMANDS, normalizeCombo, readOverrides, takenBy } from './keymap'

const ev = (key: string, code: string, mods: Partial<{ ctrl: boolean; shift: boolean; alt: boolean; meta: boolean }> = {}) => ({
  key,
  code,
  ctrlKey: !!mods.ctrl,
  shiftKey: !!mods.shift,
  altKey: !!mods.alt,
  metaKey: !!mods.meta,
})

describe('combos', () => {
  it('reads key presses the standard way', () => {
    expect(comboFromEvent(ev('e', 'KeyE', { ctrl: true }))).toBe('Ctrl+E')
    expect(comboFromEvent(ev('E', 'KeyE', { ctrl: true, shift: true }))).toBe('Ctrl+Shift+E')
    expect(comboFromEvent(ev('e', 'KeyE', { meta: true }))).toBe('Ctrl+E') // Cmd counts as Ctrl
    expect(comboFromEvent(ev('&', 'Digit7', { ctrl: true, shift: true }))).toBe('Ctrl+Shift+7') // the digit, not the symbol
    expect(comboFromEvent(ev('ArrowUp', 'ArrowUp', { alt: true }))).toBe('Alt+ArrowUp')
    expect(comboFromEvent(ev(',', 'Comma', { ctrl: true }))).toBe('Ctrl+,')
    expect(comboFromEvent(ev('F7', 'F7'))).toBe('F7')
    expect(comboFromEvent(ev('Shift', 'ShiftLeft', { shift: true }))).toBeNull()
    expect(comboFromEvent(ev('Control', 'ControlLeft', { ctrl: true }))).toBeNull()
  })

  it('normalizes and formats', () => {
    expect(normalizeCombo('shift+ctrl+e')).toBe('Ctrl+Shift+E')
    expect(normalizeCombo('cmd+k')).toBe('Ctrl+K')
    expect(normalizeCombo('Ctrl++')).toBe('Ctrl++')
    expect(formatCombo('Alt+ArrowDown')).toBe('Alt+↓')
    expect(formatCombo('Ctrl++')).toBe('Ctrl++')
  })

  it('has unique default combos, all in normal form', () => {
    const defaults = KEY_COMMANDS.map((c) => c.defaultKeys).filter((k): k is string => !!k)
    expect(new Set(defaults).size).toBe(defaults.length)
    for (const k of defaults) expect(normalizeCombo(k)).toBe(k)
  })
})

describe('bindings', () => {
  it('applies overrides, including unbinding', () => {
    const b = effectiveBindings({ 'nav.quickJump': 'Ctrl+P', 'project.export': null })
    expect(b['nav.quickJump']).toBe('Ctrl+P')
    expect(b['project.export']).toBeNull()
    expect(b['project.save']).toBe('Ctrl+S')
    expect(commandForCombo('Ctrl+P', b)).toBe('nav.quickJump')
    expect(commandForCombo('Ctrl+K', b)).toBeUndefined()
  })

  it('finds conflicts and combos the editor already uses', () => {
    const b = effectiveBindings({})
    expect(conflictsFor('nav.quickJump', 'Ctrl+S', b)).toEqual(['project.save'])
    expect(conflictsFor('project.save', 'Ctrl+S', b)).toEqual([])
    expect(takenBy('Ctrl+B')).toBe('Bold')
    expect(takenBy('Ctrl+J')).toBeUndefined()
  })

  it('keeps only sensible saved overrides', () => {
    expect(readOverrides({ 'nav.quickJump': 'ctrl+p', 'project.export': null, 'no.such': 'Ctrl+X', 'project.save': 7 })).toEqual({
      'nav.quickJump': 'Ctrl+P',
      'project.export': null,
    })
    expect(readOverrides('junk')).toEqual({})
  })
})

describe('needsModifier', () => {
  it('refuses keys that would fire while typing, and knows the menus', async () => {
    const { needsModifier } = await import('./keymap')
    expect(needsModifier('J')).toBe(true)
    expect(needsModifier('Shift+K')).toBe(true)
    expect(needsModifier('Ctrl+J')).toBe(false)
    expect(needsModifier('Alt+ArrowUp')).toBe(false)
    expect(needsModifier('F7')).toBe(false)
    expect(takenBy('Alt+V')).toBe('View menu')
  })
})
