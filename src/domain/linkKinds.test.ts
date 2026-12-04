import { describe, expect, it } from 'vitest'
import { addLinkKind, isCustomLinkKindId, linkKindInfo, linkKindKey, linkKindLabelProblem, linkKindsOf, linksOfKind, newLinkKind, PLAIN_LINK, removeLinkKind, updateLinkKind } from './linkKinds'
import type { CustomLinkKind, Project } from './types'

const debt: CustomLinkKind = { id: 'link_debt', label: 'Debt', color: 'amber', line: 'dotted' }
const project = (over: Partial<Project> = {}): Project => ({
  formatVersion: 2, id: 'p', title: 'T', author: '', chapterOrder: [], chapters: {}, codex: {},
  relationships: [
    { id: 'r1', from: 'a', to: 'b', label: '', kind: 'link_debt' },
    { id: 'r2', from: 'a', to: 'c', label: 'sister', kind: 'family' },
    { id: 'r3', from: 'b', to: 'c', label: '' },
  ],
  canvas: { positions: {} },
  linkKinds: [debt],
  ...over,
})

describe('linkKindsOf and linkKindInfo', () => {
  it('lists the plain link, the built-in kinds, then the book’s own', () => {
    expect(linkKindsOf(project()).map((k) => k.id)).toEqual([PLAIN_LINK, 'family', 'romance', 'ally', 'rival', 'link_debt'])
  })
  it('skips malformed ids', () => {
    expect(linkKindsOf({ linkKinds: [{ ...debt, id: 'link_bad id' as never }] }).map((k) => k.id)).not.toContain('link_bad id')
    expect(isCustomLinkKindId('link_a-b_1')).toBe(true)
    expect(isCustomLinkKindId('family')).toBe(false)
  })
  it('reads no kind, or one the book no longer has, as a plain link', () => {
    expect(linkKindInfo(project(), undefined).id).toBe(PLAIN_LINK)
    expect(linkKindInfo(project(), 'link_gone').id).toBe(PLAIN_LINK)
    expect(linkKindInfo(project(), 'link_debt').label).toBe('Debt')
    expect(linkKindKey(project(), { kind: 'link_gone' })).toBe(PLAIN_LINK)
    expect(linkKindKey(project(), { kind: 'rival' })).toBe('rival')
  })
})

describe('editing kinds of link', () => {
  it('needs a new name, ignoring case (the plain "Link" too)', () => {
    expect(linkKindLabelProblem(project(), '  ')).toBe('Give the kind a name.')
    expect(linkKindLabelProblem(project(), 'family')).toMatch(/already/)
    expect(linkKindLabelProblem(project(), 'LINK')).toMatch(/already/)
    expect(linkKindLabelProblem(project(), 'debt', 'link_debt')).toBeNull()
    expect(linkKindLabelProblem(project(), 'Oath')).toBeNull()
  })
  it('adds, changes and counts', () => {
    const oath = newLinkKind('  Oath ')
    expect(oath).toMatchObject({ label: 'Oath', color: 'plain', line: 'dashed' })
    expect(isCustomLinkKindId(oath.id)).toBe(true)
    const p = updateLinkKind(addLinkKind(project(), oath), oath.id, { line: 'bold' })
    expect(p.linkKinds?.at(-1)?.line).toBe('bold')
    expect(linksOfKind(p, 'link_debt')).toBe(1)
  })
  it('removing a kind makes its links plain', () => {
    const p = removeLinkKind(project(), 'link_debt')
    expect(p.linkKinds).toEqual([])
    expect(p.relationships[0]).not.toHaveProperty('kind')
    expect(p.relationships[1].kind).toBe('family')
  })
})
