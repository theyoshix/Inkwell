import { describe, expect, it } from 'vitest'
import { TREE_BRANCH_GAP, TREE_PEER_GAP, TREE_ROW_GAP, treeLayout, treeRole, type TreeCard } from './treeLayout'

const card = (id: string, x = 0, y = 0, extra: Partial<TreeCard> = {}): TreeCard => ({ id, x, y, w: 100, h: 40, ...extra })
const row = TREE_ROW_GAP + 40

describe('treeRole', () => {
  it('reads family words, ignoring case, possessives and step-, half-, great-, -in-law', () => {
    expect(treeRole('Mother of', 'family')).toBe('down')
    expect(treeRole("Mira's father", 'family')).toBe('down')
    expect(treeRole('Great-Grandfather', 'family')).toBe('down')
    expect(treeRole('stepson', 'family')).toBe('down')
    expect(treeRole('married', 'family')).toBe('peer')
    expect(treeRole('half-sister', 'family')).toBe('peer')
    expect(treeRole('brother-in-law', 'family')).toBe('peer')
  })
  it('leaves other links out of a family tree, unlabelled ones too', () => {
    expect(treeRole('rival', 'family')).toBeNull()
    expect(treeRole('', 'family', true)).toBeNull()
    expect(treeRole('grandstanding', 'family')).toBeNull()
  })
  it('reads rank and service for an org chart, and unlabelled links to a faction', () => {
    expect(treeRole('leads', 'org')).toBe('down')
    expect(treeRole('Sworn to', 'org')).toBe('down')
    expect(treeRole('co-leader', 'org')).toBe('peer')
    expect(treeRole('', 'org', true)).toBe('down')
    expect(treeRole('', 'org')).toBeNull()
    expect(treeRole('mother', 'org')).toBeNull()
  })
})

describe('treeLayout', () => {
  it('puts linked cards in rows below the root, which stays put', () => {
    const out = treeLayout('gran', [card('gran', 500, 300), card('mum', 0, 0), card('kid', 0, 0)], [
      { from: 'gran', to: 'mum', label: 'mother' },
      { from: 'kid', to: 'mum', label: 'son' },
    ], 'family')
    expect(out.gran).toEqual({ x: 500, y: 300 })
    expect(out.mum).toEqual({ x: 500, y: 300 + row })
    expect(out.kid).toEqual({ x: 500, y: 300 + 2 * row })
  })
  it('keeps equals side by side and centres their children under them', () => {
    const out = treeLayout('a', [card('a', 0, 0), card('b', 50, 0), card('c', 10, 0), card('d', 90, 0)], [
      { from: 'a', to: 'b', label: 'married' },
      { from: 'a', to: 'c', label: 'daughter' },
      { from: 'b', to: 'd', label: 'son' },
    ], 'family')
    expect(out.b).toEqual({ x: 100 + TREE_PEER_GAP, y: 0 })
    // Children in their left-to-right order, the pair centred over them.
    expect(out.c.y).toBe(row)
    expect(out.d.x - out.c.x).toBe(100 + TREE_BRANCH_GAP)
    const pairMid = (out.a.x + out.b.x + 100) / 2
    const kidsMid = (out.c.x + out.d.x + 100) / 2
    expect(kidsMid).toBe(pairMid)
  })
  it('leaves out cards linked otherwise, and cards not given', () => {
    const out = treeLayout('a', [card('a'), card('b'), card('rival')], [
      { from: 'a', to: 'b', label: 'father of' },
      { from: 'a', to: 'rival', label: 'rival' },
      { from: 'b', to: 'gone', label: 'son' },
    ], 'family')
    expect(Object.keys(out).sort()).toEqual(['a', 'b'])
  })
  it('gives nothing when no other card is linked', () => {
    expect(treeLayout('a', [card('a'), card('b')], [{ from: 'a', to: 'b', label: 'friend' }], 'family')).toEqual({})
    expect(treeLayout('nope', [card('a')], [], 'family')).toEqual({})
  })
  it('survives loops: each card is placed once', () => {
    const out = treeLayout('a', [card('a'), card('b'), card('c')], [
      { from: 'a', to: 'b', label: 'son' },
      { from: 'b', to: 'c', label: 'son' },
      { from: 'c', to: 'a', label: 'son' },
    ], 'family')
    expect(Object.keys(out)).toHaveLength(3)
    expect(out.b.y).toBe(out.c.y)
  })
  it('lays out an org chart from a faction, its unlabelled members below', () => {
    const out = treeLayout('guild', [card('guild', 0, 0, { faction: true }), card('boss', 10), card('grunt', 20)], [
      { from: 'guild', to: 'boss', label: '' },
      { from: 'grunt', to: 'boss', label: 'serves' },
    ], 'org')
    expect(out.boss.y).toBe(row)
    expect(out.grunt.y).toBe(2 * row)
  })
  it('spaces branches so subtrees never overlap', () => {
    const cards = ['r', 'a', 'b', 'a1', 'a2', 'b1'].map((id, i) => card(id, i * 10))
    const out = treeLayout('r', cards, [
      { from: 'r', to: 'a', label: 'son' }, { from: 'r', to: 'b', label: 'son' },
      { from: 'a', to: 'a1', label: 'son' }, { from: 'a', to: 'a2', label: 'son' }, { from: 'b', to: 'b1', label: 'son' },
    ], 'family')
    expect(out.a2.x + 100).toBeLessThanOrEqual(out.b1.x)
    expect(out.a.x + 100).toBeLessThanOrEqual(out.b.x)
  })
})

describe('treeRole and link kinds', () => {
  it('counts Family links down and Romance side by side when the label says nothing', () => {
    expect(treeRole('', 'family', false, 'family')).toBe('down')
    expect(treeRole('', 'family', false, 'romance')).toBe('peer')
    expect(treeRole('wed in secret', 'family', false, 'family')).toBe('peer')
    expect(treeRole('', 'family', false, 'rival')).toBeNull()
    expect(treeRole('', 'org', false, 'family')).toBeNull()
  })
})
