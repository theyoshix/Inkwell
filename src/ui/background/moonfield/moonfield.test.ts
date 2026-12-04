import { describe, expect, it } from 'vitest'
import FRAG_SRC from './moonfield.frag.glsl?raw'
import { moonPlacement } from '../../sky/placement'
import { MOONFIELD_UNIFORMS } from './renderer'

describe('moonfield shader', () => {
  it('declares exactly the uniforms the renderer sets', () => {
    const declared = [...FRAG_SRC.matchAll(/^uniform\s+\w+\s+(\w+)/gm)].map((m) => m[1]).sort()
    expect(declared).toEqual([...MOONFIELD_UNIFORMS].sort())
  })

  it('is GLSL ES 3.00 with balanced braces', () => {
    expect(FRAG_SRC.startsWith('#version 300 es')).toBe(true)
    expect(FRAG_SRC.split('{').length).toBe(FRAG_SRC.split('}').length)
  })
})

describe('moonPlacement', () => {
  it("sits in the workspace's top-right corner, fully inside it", () => {
    const ws = { x: 250, y: 50, w: 900, h: 700 }
    const m = moonPlacement(ws, { w: 1600, h: 900 })
    expect(m.r).toBeCloseTo(98)
    expect(m.x + m.r).toBeLessThanOrEqual(ws.x + ws.w)
    expect(m.y - m.r).toBeGreaterThanOrEqual(ws.y)
    expect(m.x).toBeGreaterThan(ws.x + ws.w / 2)
  })

  it('stays a readable size on small and huge workspaces', () => {
    expect(moonPlacement({ x: 0, y: 0, w: 200, h: 200 }, { w: 800, h: 600 }).r).toBe(48)
    expect(moonPlacement({ x: 0, y: 0, w: 4000, h: 3000 }, { w: 4000, h: 3000 }).r).toBe(140)
    expect(moonPlacement(null, { w: 1000, h: 800 }).x).toBeGreaterThan(500)
  })
})
