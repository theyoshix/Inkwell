import { describe, expect, it } from 'vitest'
import { linksBetween, moveLink, pairNote, removeLink, setPairNote, twinLink } from './links'
import { linkInfo, linkKindInfo, pickedLinkColors, removeLinkKind, setLinkKindColor } from './linkKinds'
import type { Project } from './types'

const project = (): Project => ({
  formatVersion: 2, id: 'p', title: 'T', author: '', chapterOrder: [], chapters: {}, codex: {},
  relationships: [
    { id: 'r1', from: 'a', to: 'b', label: 'Sisters', kind: 'family' },
    { id: 'r2', from: 'a', to: 'c', label: '' },
    { id: 'r3', from: 'b', to: 'a', label: 'rivals', kind: 'rival', color: '#AA3300' },
    { id: 'r4', from: 'a', to: 'b', label: 'classmates' },
  ],
  canvas: { positions: {} },
  linkKinds: [{ id: 'link_debt', label: 'Debt', color: '#00aa88', line: 'dotted' }],
})
const ids = (p: Project) => p.relationships.map((r) => r.id)

describe('several links between two cards', () => {
  it('finds them either way round, the top one first', () => {
    expect(linksBetween(project(), 'b', 'a').map((r) => r.id)).toEqual(['r1', 'r3', 'r4'])
  })
  it('knows a link that already says the same', () => {
    expect(twinLink(project(), 'b', 'a', ' sisters ')?.id).toBe('r1')
    expect(twinLink(project(), 'a', 'b', 'enemies')).toBeUndefined()
    // No words says nothing: a second one is a twin; beside links with words it isn't.
    expect(twinLink(project(), 'c', 'a', '')?.id).toBe('r2')
    expect(twinLink(project(), 'a', 'b', '')).toBeUndefined()
  })
  it('moves one among its pair, leaving other pairs where they are', () => {
    expect(ids(moveLink(project(), 'r4', 0))).toEqual(['r4', 'r2', 'r1', 'r3'])
    expect(ids(moveLink(project(), 'r1', 1))).toEqual(['r3', 'r2', 'r1', 'r4'])
    expect(ids(moveLink(project(), 'r1', 9))).toEqual(['r3', 'r2', 'r4', 'r1'])
    const p = project()
    expect(moveLink(p, 'r1', 0)).toBe(p)
    expect(moveLink(p, 'r2', 3)).toBe(p)
  })
})

describe('link colors', () => {
  it('colors a built-in kind, and gives it back its usual one', () => {
    const p = setLinkKindColor(project(), 'family', '#123456')
    expect(linkKindInfo(p, 'family')).toMatchObject({ color: '#123456', line: 'bold' })
    expect(setLinkKindColor(p, 'family', null)).toEqual(project())
    expect(linkKindInfo(setLinkKindColor(project(), 'link', 'green'), undefined).color).toBe('green')
  })
  it('colors one of the book’s own kinds', () => {
    expect(linkKindInfo(setLinkKindColor(project(), 'link_debt', 'rose'), 'link_debt').color).toBe('rose')
    expect(linkKindInfo(setLinkKindColor(project(), 'link_debt', null), 'link_debt').color).toBe('plain')
  })
  it('a link’s own color wins over its kind’s, and stays when the kind goes', () => {
    const p = project()
    expect(linkInfo(p, p.relationships[2])).toMatchObject({ id: 'rival', color: '#AA3300', line: 'dash-dot' })
    expect(linkInfo(p, p.relationships[0]).color).toBe('amber')
    const gone = removeLinkKind({ ...p, relationships: [{ id: 'x', from: 'a', to: 'b', label: '', kind: 'link_debt', color: '#010203' }] }, 'link_debt')
    expect(linkInfo(gone, gone.relationships[0])).toMatchObject({ id: 'link', color: '#010203' })
  })
  it('lists the colors picked in the book, each once', () => {
    const p = setLinkKindColor(project(), 'ally', '#aa3300')
    expect(pickedLinkColors(p)).toEqual(['#aa3300', '#00aa88'])
  })
})

describe('the note on two linked cards', () => {
  const noted = () => setPairNote(project(), 'b', 'a', 'She never told him.')
  it('belongs to the pair, whichever way round and whichever link is on top', () => {
    expect(pairNote(noted(), 'a', 'b')).toBe('She never told him.')
    expect(pairNote(noted(), 'a', 'c')).toBe('')
    const p = setPairNote(moveLink(noted(), 'r4', 0), 'a', 'b', 'He knows.')
    expect(p.relationships.filter((r) => r.note)).toHaveLength(1)
    expect(pairNote(p, 'a', 'b')).toBe('He knows.')
  })
  it('goes when it is blank, and needs a link', () => {
    expect(setPairNote(noted(), 'a', 'b', ' ').relationships).toEqual(project().relationships)
    const p = project()
    expect(setPairNote(p, 'b', 'c', 'x')).toBe(p)
    expect(setPairNote(p, 'a', 'b', '')).toBe(p)
  })
  it('passes to another of their links when its own is removed, and goes with the last', () => {
    let p = removeLink(noted(), 'r1')
    expect(pairNote(p, 'a', 'b')).toBe('She never told him.')
    p = removeLink(removeLink(p, 'r3'), 'r4')
    expect(ids(p)).toEqual(['r2'])
    expect(removeLink(p, 'gone')).toBe(p)
  })
})
