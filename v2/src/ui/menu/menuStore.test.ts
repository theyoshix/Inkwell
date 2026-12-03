import { describe, expect, it } from 'vitest'
import { collectMenuContributions, contextMenuAnchor, contributeToMenu } from './menuStore'

const item = (label: string) => ({ label, onSelect: () => {} })
const labels = async (slot: string) => {
  const { top, bottom } = await collectMenuContributions(slot, {})
  return { top: top.map((e) => ('label' in e ? e.label : e.kind)), bottom: bottom.map((e) => ('label' in e ? e.label : e.kind)) }
}

describe('menu contributions', () => {
  it('replaces a keyed contribution in place instead of duplicating it', async () => {
    contributeToMenu('t1', () => [item('A')], 'bottom', 'a')
    contributeToMenu('t1', () => [item('B')], 'bottom', 'b')
    // The module that registered "a" runs again (hot reload): still one A, still first.
    contributeToMenu('t1', () => [item('A2')], 'bottom', 'a')
    const { bottom } = await labels('t1')
    expect(bottom.filter((l) => l !== 'separator')).toEqual(['A2', 'B'])
  })

  it('keeps unkeyed contributions additive and unregisters them', async () => {
    const off = contributeToMenu('t2', () => [item('X')], 'top')
    contributeToMenu('t2', () => [item('Y')], 'top')
    expect((await labels('t2')).top.filter((l) => l !== 'separator')).toEqual(['X', 'Y'])
    off()
    expect((await labels('t2')).top.filter((l) => l !== 'separator')).toEqual(['Y'])
  })
})

describe('contextMenuAnchor', () => {
  const el = (left: number, top: number, w: number, h: number) =>
    ({ getBoundingClientRect: () => ({ left, top, right: left + w, bottom: top + h, width: w, height: h }) }) as unknown as Element

  it('opens at the pointer for a right-click over the element', () => {
    expect(contextMenuAnchor({ x: 120, y: 40 }, el(100, 20, 200, 50))).toEqual({ type: 'point', x: 120, y: 40 })
  })
  it('opens under the element from the keyboard (a point off it, often 0,0)', () => {
    const target = el(100, 20, 200, 50)
    expect(contextMenuAnchor({ x: 0, y: 0 }, target)).toMatchObject({ type: 'rect', rect: { left: 100, top: 20 } })
  })
  it('keeps the point when there is nothing to measure', () => {
    expect(contextMenuAnchor({ x: 5, y: 5 }, null)).toEqual({ type: 'point', x: 5, y: 5 })
  })
})
