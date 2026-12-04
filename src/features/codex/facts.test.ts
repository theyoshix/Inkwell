import { describe, expect, it } from 'vitest'
import type { CodexEntry } from '@/domain/types'
import { renameInEntry } from '@/features/rename/renameEverywhere'
import { searchProject } from '@/features/search/searchProject'
import { changeAt, changeFrom, changesOf, codexAt, entryAt, removeChange, renameField, setFactAt } from './facts'

const book = { chapterOrder: ['c1', 'c2', 'c3', 'c4'] }
const mira: CodexEntry = {
  id: 'mira', kind: 'character', name: 'Mira', aliases: [], summary: '',
  fields: { Status: 'alive', Role: 'courier' },
  changes: [
    // Out of order on purpose: story order is what counts.
    { id: 'f2', field: 'Status', chapterId: 'c4', value: 'alive again' },
    { id: 'f1', field: 'Status', chapterId: 'c2', value: 'dead' },
  ],
}

describe('entryAt', () => {
  it('reads each detail as of a chapter, from the latest change at or before it', () => {
    expect(entryAt(mira, book, 'c1').fields).toEqual({ Status: 'alive', Role: 'courier' })
    expect(entryAt(mira, book, 'c2').fields.Status).toBe('dead')
    expect(entryAt(mira, book, 'c3').fields.Status).toBe('dead')
    expect(entryAt(mira, book, 'c4').fields.Status).toBe('alive again')
  })
  it('at the start, or with no changes, is the entry itself', () => {
    expect(entryAt(mira, book, null)).toBe(mira)
    const plain = { ...mira, changes: undefined }
    expect(entryAt(plain, book, 'c4')).toBe(plain)
  })
  it('ignores changes on chapters no longer in the book, and on details it no longer has', () => {
    const odd: CodexEntry = { ...mira, changes: [{ id: 'x', field: 'Status', chapterId: 'gone', value: '?' }, { id: 'y', field: 'Hair', chapterId: 'c1', value: 'red' }] }
    expect(entryAt(odd, book, 'c4').fields).toEqual(mira.fields)
    expect(changesOf(odd, book)).toEqual([])
  })
  it('an unknown chapter reads as the start', () => {
    expect(entryAt(mira, book, 'nope').fields.Status).toBe('alive')
  })
})

describe('changesOf and changeAt', () => {
  it('lists changes in story order', () => {
    expect(changesOf(mira, book).map((c) => c.id)).toEqual(['f1', 'f2'])
  })
  it('finds the change a detail reads from', () => {
    expect(changeAt(mira, book, 'Status', 'c3')?.id).toBe('f1')
    expect(changeAt(mira, book, 'Status', 'c1')).toBeUndefined()
    expect(changeAt(mira, book, 'Role', 'c4')).toBeUndefined()
  })
})

describe('setFactAt', () => {
  it('edits the change in effect at a chapter', () => {
    const next = setFactAt(mira, book, 'Status', 'c3', 'buried')
    expect(next.changes?.find((c) => c.id === 'f1')?.value).toBe('buried')
    expect(next.fields.Status).toBe('alive')
  })
  it('edits the starting value before any change, or at the start', () => {
    expect(setFactAt(mira, book, 'Status', 'c1', 'hurt').fields.Status).toBe('hurt')
    expect(setFactAt(mira, book, 'Status', null, 'hurt').fields.Status).toBe('hurt')
  })
  it('adds a new detail at the start', () => {
    expect(setFactAt(mira, book, 'Scar', 'c3', 'left hand').fields.Scar).toBe('left hand')
  })
})

describe('changeFrom', () => {
  it('starts a change from a chapter with what it read just before', () => {
    const next = changeFrom(mira, book, 'Role', 'c3')
    const added = next.changes?.at(-1)
    expect(added).toMatchObject({ field: 'Role', chapterId: 'c3', value: 'courier' })
    expect(entryAt(next, book, 'c3').fields.Role).toBe('courier')
    expect(changeFrom(mira, book, 'Status', 'c3').changes?.at(-1)?.value).toBe('dead')
  })
  it('does nothing where the detail already changes', () => {
    expect(changeFrom(mira, book, 'Status', 'c2')).toBe(mira)
  })
})

describe('removeChange', () => {
  it('drops one change, and the list when it empties', () => {
    const one = removeChange(mira, 'f1')
    expect(entryAt(one, book, 'c3').fields.Status).toBe('alive')
    expect(removeChange(one, 'f2').changes).toBeUndefined()
  })
})

describe('renameField', () => {
  it('renames a detail in place, its changes with it', () => {
    const next = renameField(mira, 'Status', 'State')
    expect(Object.keys(next.fields)).toEqual(['State', 'Role'])
    expect(entryAt(next, book, 'c2').fields.State).toBe('dead')
  })
  it('removes a detail and its changes', () => {
    const next = renameField(mira, 'Status', null)
    expect(next.fields).toEqual({ Role: 'courier' })
    expect(next.changes).toBeUndefined()
  })
})

describe('codexAt', () => {
  it('gives every entry as of a chapter', () => {
    expect(codexAt({ ...book, codex: { mira } }, 'c2')[0].fields.Status).toBe('dead')
  })
})

describe('changes elsewhere', () => {
  it('renaming everywhere reaches what details change to', () => {
    const vossy: CodexEntry = { ...mira, changes: [{ id: 'f', field: 'Status', chapterId: 'c2', value: 'killed by Voss' }] }
    expect(renameInEntry(vossy, 'Voss', 'Vane').changes?.[0].value).toBe('killed by Vane')
  })
  it('project search finds them', () => {
    const vossy: CodexEntry = { ...mira, changes: [{ id: 'f', field: 'Status', chapterId: 'c2', value: 'killed by Voss' }] }
    const project = { formatVersion: 2, id: 'p', title: 'T', author: '', chapterOrder: [], chapters: {}, codex: { mira: vossy }, relationships: [], canvas: { positions: {} } } as const
    const found = searchProject(project as never, { query: 'Voss', caseSensitive: true, wholeWord: true })
    expect(found.codex[0].hits.map((h) => h.field)).toEqual(['Status (later)'])
  })
})
