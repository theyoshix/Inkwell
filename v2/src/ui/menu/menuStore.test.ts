import { describe, expect, it } from 'vitest'
import { collectMenuContributions, contributeToMenu } from './menuStore'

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
