import { describe, expect, it } from 'vitest'
import type { CustomKind } from '@/domain/types'
import { kindStyles } from './kindCss'

describe('kindStyles', () => {
  it('tints a kind’s classes with its color’s token', () => {
    const css = kindStyles([{ id: 'kind_ship', label: 'Ship', color: 'blue', shape: 'hexagon', fields: [] }])
    expect(css).toContain('.card-face--kind_ship { --face-color: var(--kind-lore); }')
    expect(css).toContain('.timeline .timeline-kind--kind_ship { background: var(--kind-lore); }')
    expect(css.split('\n')).toHaveLength(7)
  })
  it('writes nothing for no kinds, and skips ids unsafe in a selector', () => {
    expect(kindStyles(undefined)).toBe('')
    expect(kindStyles([{ id: 'kind_x}{' as CustomKind['id'], label: 'X', color: 'rose', shape: 'circle', fields: [] }])).toBe('')
  })
})
