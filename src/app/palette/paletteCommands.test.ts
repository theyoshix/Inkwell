import { describe, expect, it, vi } from 'vitest'
import type { Project } from '@/domain/types'
import { filterPalette, menuCommands, placeCommands } from './paletteCommands'

const noop = () => {}
const menus = [
  {
    label: 'File',
    entries: () => [
      { label: 'Open project…', keys: 'Ctrl+O', onSelect: noop },
      { kind: 'separator' as const },
      { label: 'Save', disabled: true, onSelect: noop },
    ],
  },
  {
    label: 'Edit',
    entries: () => [
      { label: 'Undo delete chapter', onSelect: noop },
      { label: 'Cut', onSelect: noop },
    ],
  },
  { label: 'View', entries: () => [{ label: 'Focus mode', checked: true, onSelect: noop }] },
]

const project = {
  chapterOrder: ['c1'],
  chapters: { c1: { id: 'c1', title: 'Ashfall' } },
  codex: { e1: { id: 'e1', kind: 'location', name: 'Hollowmere' } },
} as unknown as Project

describe('menuCommands', () => {
  it('lists enabled menu entries, without clipboard ones or ellipses', () => {
    expect(menuCommands(menus).map((c) => [c.group, c.label])).toEqual([
      ['File', 'Open project'],
      ['Edit', 'Undo delete chapter'],
      ['View', 'Focus mode'],
    ])
    expect(menuCommands(menus)[0].keys).toBe('Ctrl+O')
    expect(menuCommands(menus)[2].checked).toBe(true)
  })
})

describe('placeCommands', () => {
  it('opens chapters and entries', () => {
    const open = { chapter: vi.fn(), entry: vi.fn() }
    const places = placeCommands(project, open)
    expect(places.map((p) => [p.label, p.group])).toEqual([
      ['Ashfall', 'Chapter 1'],
      ['Hollowmere', 'Location'],
    ])
    places[1].run()
    expect(open.entry).toHaveBeenCalledWith('e1')
  })
})

describe('filterPalette', () => {
  const commands = menuCommands(menus)
  const places = placeCommands(project, { chapter: noop, entry: noop })

  it('shows commands only, recent first, when nothing is typed', () => {
    expect(filterPalette('', commands, places, ['View/Focus mode']).map((c) => c.label)).toEqual(['Focus mode', 'Open project', 'Undo delete chapter'])
  })

  it('matches commands and places by name', () => {
    expect(filterPalette('hollow', commands, places).map((c) => c.label)).toEqual(['Hollowmere'])
    expect(filterPalette('focus', commands, places)[0].label).toBe('Focus mode')
  })
})
