import { describe, expect, it } from 'vitest'
import {
  addKind,
  BUILTIN_KINDS,
  entriesOfKind,
  isCustomKindId,
  kindInfo,
  kindLabelProblem,
  kindPlural,
  kindsOf,
  kindWithArticle,
  newKind,
  parseFields,
  removeKind,
  updateKind,
} from './kinds'
import type { CodexEntry, CustomKind, Project } from './types'

const spell: CustomKind = { id: 'kind_spell', label: 'Spell', color: 'violet', shape: 'diamond', fields: ['Cost', 'Range'] }
const entry = (id: string, kind: CodexEntry['kind']): CodexEntry => ({ id, kind, name: id, aliases: [], summary: '', fields: {} })
const project: Project = {
  formatVersion: 2,
  id: 'p',
  title: 't',
  author: '',
  chapterOrder: [],
  chapters: {},
  codex: { a: entry('a', 'kind_spell'), b: entry('b', 'kind_spell'), c: entry('c', 'character') },
  kinds: [spell],
  relationships: [],
  canvas: { positions: {} },
}

describe('kinds', () => {
  it('lists the built-in kinds, then the book’s own', () => {
    expect(kindsOf(project).map((k) => k.id)).toEqual(['character', 'location', 'item', 'faction', 'lore', 'kind_spell'])
    expect(kindsOf({}).length).toBe(BUILTIN_KINDS.length)
  })

  it('leaves out malformed ids, which would be unsafe in class names', () => {
    expect(kindsOf({ kinds: [{ ...spell, id: 'kind_a b{}' as CustomKind['id'] }] }).length).toBe(5)
    expect(isCustomKindId('kind_x1-y')).toBe(true)
    expect(isCustomKindId('character')).toBe(false)
  })

  it('knows a kind, and reads one the book no longer has as plain', () => {
    expect(kindInfo(project, 'kind_spell')).toMatchObject({ label: 'Spell', shape: 'diamond', builtin: false })
    expect(kindInfo(project, 'item')).toMatchObject({ label: 'Item', shape: 'diamond', builtin: true })
    expect(kindInfo(project, 'kind_gone')).toMatchObject({ label: 'Other', color: 'plain', fields: [] })
  })

  it('names kinds in sentences', () => {
    expect(kindPlural({ id: 'character', label: 'Character' })).toBe('Characters')
    expect(kindPlural({ id: 'lore', label: 'Lore' })).toBe('Lore')
    expect(kindPlural({ id: 'kind_a', label: 'Sorcery' })).toBe('Sorceries')
    expect(kindPlural({ id: 'kind_b', label: 'Day' })).toBe('Days')
    expect(kindPlural({ id: 'kind_c', label: 'Witch' })).toBe('Witches')
    expect(kindPlural({ id: 'kind_d', label: 'Gods' })).toBe('Gods')
    expect(kindWithArticle({ id: 'item', label: 'Item' })).toBe('an item')
    expect(kindWithArticle({ id: 'kind_spell', label: 'Spell' })).toBe('a spell')
    expect(kindWithArticle({ id: 'lore', label: 'Lore' })).toBe('lore')
  })

  it('wants a new name, unlike any other kind’s', () => {
    expect(kindLabelProblem(project, '  ')).toMatch(/name/)
    expect(kindLabelProblem(project, 'character')).toMatch(/Character/)
    expect(kindLabelProblem(project, 'SPELL')).toMatch(/Spell/)
    expect(kindLabelProblem(project, 'Spell', 'kind_spell')).toBeNull()
    expect(kindLabelProblem(project, 'Ship')).toBeNull()
  })

  it('adds, changes and removes kinds; removed ones’ entries become lore', () => {
    const ship = newKind('  Ship ')
    expect(ship).toMatchObject({ label: 'Ship', color: 'plain', shape: 'rounded', fields: [] })
    expect(isCustomKindId(ship.id)).toBe(true)
    const added = addKind(project, ship)
    expect(added.kinds?.map((k) => k.label)).toEqual(['Spell', 'Ship'])
    expect(updateKind(added, ship.id, { color: 'blue' }).kinds?.[1].color).toBe('blue')
    expect(entriesOfKind(project, 'kind_spell')).toBe(2)
    const removed = removeKind(project, 'kind_spell')
    expect(removed.kinds).toEqual([])
    expect([removed.codex.a.kind, removed.codex.b.kind, removed.codex.c.kind]).toEqual(['lore', 'lore', 'character'])
  })

  it('reads suggested details typed as a list', () => {
    expect(parseFields('Cost, Range; cost\n School ,,')).toEqual(['Cost', 'Range', 'School'])
  })
})
