import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import FRAG_SRC from './moonfield.frag.glsl?raw'
import { moonPlacement } from '../../sky/placement'
import BAKE_SRC from '../../../../scripts/moon-face.py?raw'
import { MOONFIELD_UNIFORMS } from './renderer'

describe('moonfield shader', () => {
  it('declares exactly the uniforms the renderer sets', () => {
    const declared = [...FRAG_SRC.matchAll(/^uniform\s+\w+\s+(\w+)/gm)].map((m) => m[1]).sort()
    expect(declared).toEqual([...MOONFIELD_UNIFORMS].sort())
  })

  it('reads the moon picture the way it was baked', () => {
    const baked = (name: string) => Number(BAKE_SRC.match(new RegExp(`^${name} = ([\\d.]+)`, 'm'))?.[1])
    const read = (name: string) => Number(FRAG_SRC.match(new RegExp(`const float ${name} = ([\\d.]+)`))?.[1])
    expect(read('FACE_DISC')).toBe(baked('DISC'))
    expect(read('FACE_SLOPE')).toBe(baked('SLOPE'))
    expect(read('FACE_SIZE')).toBe(baked('SIZE'))
  })

  it("keeps the sky's faint glows from banding: a grain last, and no blur over it", () => {
    const outputs = [...FRAG_SRC.matchAll(/fragColor = .*;/g)].map((m) => m[0])
    expect(outputs).toHaveLength(1)
    expect(outputs[0]).toContain('+ grain')
    const css = readFileSync(new URL('../../theme/skins/selene.css', import.meta.url), 'utf8')
    const sidePanels = css.match(/\.ai-panel\) \{\s+background: var\(--moon-veil\)[^}]*\}/)?.[0]
    expect(sidePanels).toContain('backdrop-filter: none')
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
