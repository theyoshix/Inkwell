// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest'
import { createShaderField, FLARE_LIFE, PULSE_LIFE, RING_LIFE, SHADER_FIELD_UNIFORMS, STANDARD_LOOKS } from '../shaderField'
import BODIES_COMMON from './common.glsl?raw'
import { FIELD_SHADERS } from './fields'

describe('the shared field shaders', () => {
  for (const [kind, src] of Object.entries(FIELD_SHADERS)) {
    // No GPU in tests: at least make sure shader and loop agree on every
    // uniform, since a mismatch fails silently on the GPU.
    it(`${kind}: declares exactly the uniforms the loop sets, once`, () => {
      const declared = [...src.matchAll(/^uniform\s+\w+\s+(\w+)/gm)].map((m) => m[1]).sort()
      expect(declared).toEqual([...SHADER_FIELD_UNIFORMS].sort())
    })
    it(`${kind}: is GLSL ES 3.00 with balanced braces, and writes its color`, () => {
      expect(src.startsWith('#version 300 es')).toBe(true)
      expect(src.split('{').length).toBe(src.split('}').length)
      expect(src.split('(').length).toBe(src.split(')').length)
      expect(src.slice(BODIES_COMMON.length)).toMatch(/void main\(\)[\s\S]*fragColor\s*=/)
    })
    // GLSL ES 3.00 reserves these for later use; naming a variable after one
    // fails to compile on the GPU (as `active` once did).
    it(`${kind}: names nothing after a reserved word`, () => {
      const reserved = 'active|asm|cast|class|common|double|enum|extern|external|filter|fixed|goto|half|input|inline|interface|long|namespace|noinline|output|packed|partition|public|resource|sample|short|sizeof|static|superp|template|this|typedef|union|unsigned|using|varying|attribute'
      const declared = new RegExp(`\\b(?:float|int|bool|vec[234]|ivec[234]|mat[234]|const\\s+\\w+)\\s+(${reserved})\\b`)
      expect(src.replace(/\/\/.*$/gm, '')).not.toMatch(declared)
    })
  }

  it('fades events over the same lifetimes as the loop', () => {
    const life = (name: string) => Number(new RegExp(`const float ${name} = ([\\d.]+);`).exec(BODIES_COMMON)?.[1])
    expect(life('FLARE_LIFE')).toBe(FLARE_LIFE)
    expect(life('RING_LIFE')).toBe(RING_LIFE)
    expect(life('PULSE_LIFE')).toBe(PULSE_LIFE)
  })

  it('keeps their arrays the sizes the loop fills', () => {
    expect(BODIES_COMMON).toMatch(/u_flares\[5\]/)
    expect(BODIES_COMMON).toMatch(/u_rings\[4\]/)
    expect(BODIES_COMMON).toMatch(/u_pulses\[3\]/)
  })
})

/** A stand-in WebGL2 context: compiles anything, and remembers the last value of each uniform. */
function fakeGl() {
  const uniforms = new Map<string, unknown>()
  let draws = 0
  const set = (loc: unknown, ...v: unknown[]) => void uniforms.set(loc as string, v.length === 1 ? v[0] : v)
  const known: Record<string, unknown> = {
    getShaderParameter: () => true,
    getProgramParameter: () => true,
    getUniformLocation: (_p: unknown, name: string) => name,
    drawArrays: () => void draws++,
    uniform1f: set,
    uniform1i: set,
    uniform2f: set,
    uniform2fv: set,
    uniform3fv: set,
    uniform4fv: set,
    uniform1fv: set,
  }
  const gl = new Proxy({}, { get: (_t, prop: string) => (prop in known ? known[prop] : () => ({})) })
  return { gl, uniforms, draws: () => draws }
}

function fakeCanvas(gl: object) {
  return { getContext: () => gl, clientWidth: 800, clientHeight: 600, width: 0, height: 0 } as unknown as HTMLCanvasElement
}

describe('the shared frame loop', () => {
  it('draws one still frame in Static and never starts', () => {
    const raf = vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation(() => 1)
    const { gl, draws } = fakeGl()
    const field = createShaderField(fakeCanvas(gl), { name: 'Test', frag: FIELD_SHADERS.orrery, looks: STANDARD_LOOKS })!
    field.setLevel('static')
    const after = draws()
    expect(after).toBeGreaterThan(0)
    field.start()
    expect(raf).not.toHaveBeenCalled()
    field.setLevel('full')
    field.start()
    expect(raf).toHaveBeenCalledTimes(1)
    field.dispose()
    raf.mockRestore()
  })

  it('passes panels, the pointer and events in canvas pixels, and shows what happened', () => {
    const { gl, uniforms } = fakeGl()
    const canvas = fakeCanvas(gl)
    const field = createShaderField(canvas, { name: 'Test', frag: FIELD_SHADERS.tracefield, looks: STANDARD_LOOKS })!
    field.setLevel('calm')
    field.setPanels([{ x: 10, y: 40, w: 200, h: 500 }, null, { x: 600, y: 40, w: 190, h: 500 }], 2)
    field.setPointer(100, 200)
    field.typingFlare(300, 320)
    field.impact(50, 60, 0.9)
    field.syncPulse(600, 300, Math.PI)
    field.redraw()
    expect(canvas.width).toBe(800)
    expect([...(uniforms.get('u_panels') as Float32Array)].slice(0, 4)).toEqual([10, 40, 200, 500])
    expect([...(uniforms.get('u_panels') as Float32Array)].slice(4, 8)).toEqual([0, 0, 0, 0])
    expect(uniforms.get('u_focusedPanel')).toBe(2)
    expect([...(uniforms.get('u_mouse') as Float32Array)]).toEqual([100, 200])
    const flares = uniforms.get('u_flares') as Float32Array
    expect([flares[0], flares[1]]).toEqual([300, 320])
    expect(flares[2]).toBeLessThan(0.5)
    expect(flares[5]).toBe(999)
    const rings = uniforms.get('u_rings') as Float32Array
    expect(rings[0]).toBe(50)
    expect(rings[3]).toBeCloseTo(0.9)
    const pulses = uniforms.get('u_pulses') as Float32Array
    expect(pulses[3]).toBeCloseTo(Math.PI)
    // Calm has no events of its own.
    expect(uniforms.get('u_events')).toBe(0)
    field.setPointer(null, 0)
    field.redraw()
    expect([...(uniforms.get('u_mouse') as Float32Array)]).toEqual([-1, -1])
    field.dispose()
  })

  it('reuses the oldest slot when typing outpaces the flares', () => {
    const { gl, uniforms } = fakeGl()
    const field = createShaderField(fakeCanvas(gl), { name: 'Test', frag: FIELD_SHADERS.inkfield, looks: STANDARD_LOOKS })!
    for (let i = 0; i < 7; i++) field.typingFlare(i * 10, 0)
    field.redraw()
    const xs = [...(uniforms.get('u_flares') as Float32Array)].filter((_, i) => i % 3 === 0)
    expect(xs).toHaveLength(5)
    expect(xs).toContain(60)
    expect(new Set(xs).size).toBe(5)
    field.dispose()
  })

  it('gives up cleanly without WebGL2', () => {
    const canvas = { getContext: () => null } as unknown as HTMLCanvasElement
    expect(createShaderField(canvas, { name: 'Test', frag: FIELD_SHADERS.orrery, looks: STANDARD_LOOKS })).toBeNull()
  })

  it('makes Calm slower and eventless, and Static still', () => {
    expect(STANDARD_LOOKS.calm.timeScale).toBeLessThan(STANDARD_LOOKS.full.timeScale)
    expect(STANDARD_LOOKS.calm.events).toBe(false)
    expect(STANDARD_LOOKS.static).toMatchObject({ fps: 0, timeScale: 0, events: false })
  })
})
