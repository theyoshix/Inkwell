import { describe, expect, it } from 'vitest'
import { BUILTIN_LINK_KINDS, PLAIN_LINK_INFO } from '@/domain/linkKinds'
import { linkStyleVars } from './linkStyle'

describe('linkStyleVars', () => {
  it('a plain link keeps the accent and a solid line', () => {
    expect(linkStyleVars(PLAIN_LINK_INFO)).toEqual({ '--link-dash': 'none' })
  })
  it('tints from the region colors’ tokens', () => {
    expect(linkStyleVars({ color: 'amber', line: 'bold' })).toEqual({ '--link-color': 'var(--kind-item)', '--link-dash': 'none', '--link-width': '3px' })
  })
  it('gives every built-in kind its own line, so they differ without color', () => {
    const lines = BUILTIN_LINK_KINDS.map((k) => JSON.stringify([linkStyleVars(k)['--link-dash'], linkStyleVars(k)['--link-width']]))
    expect(new Set([...lines, JSON.stringify(['none', undefined])]).size).toBe(BUILTIN_LINK_KINDS.length + 1)
  })
})
