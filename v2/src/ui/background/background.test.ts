// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { effectiveEffects } from '../prefs/prefsStore'
import { isTypingKey, panelIndexOf } from './fieldInputs'
import { emitFieldEvent, onFieldEvent, type FieldEvent } from './fieldEvents'
import FRAG_SRC from './hexfield/hexfield.frag.glsl?raw'
import { CALM, FALLBACK_COLORS, FULL, parseCssColor, readFieldColors, STATIC } from './hexfield/params'
import { HEXFIELD_UNIFORMS } from './hexfield/renderer'

describe('hexfield shader', () => {
  // WebGL isn't available in tests, so at least make sure the shader and the
  // renderer agree on every uniform: a mismatch fails silently on the GPU.
  it('declares exactly the uniforms the renderer sets', () => {
    const declared = [...FRAG_SRC.matchAll(/^uniform\s+\w+\s+(\w+)/gm)].map((m) => m[1]).sort()
    expect(declared).toEqual([...HEXFIELD_UNIFORMS].sort())
  })

  it('is GLSL ES 3.00 with balanced braces', () => {
    expect(FRAG_SRC.startsWith('#version 300 es')).toBe(true)
    expect(FRAG_SRC.split('{').length).toBe(FRAG_SRC.split('}').length)
  })
})

describe('field colors', () => {
  it('parses the color forms tokens use', () => {
    expect(parseCssColor('#00dcff')).toEqual([0, 220 / 255, 1])
    expect(parseCssColor(' #fff ')).toEqual([1, 1, 1])
    expect(parseCssColor('rgb(0 220 255 / 0.35)')).toEqual([0, 220 / 255, 1])
    expect(parseCssColor('rgba(28, 74, 90, 1)')).toEqual([28 / 255, 74 / 255, 90 / 255])
    expect(parseCssColor('transparent')).toBeNull()
  })

  it('reads tokens, falling back per color', () => {
    const style = { getPropertyValue: (n: string) => (n === '--field-bright' ? '#ff0000' : 'nonsense') }
    const c = readFieldColors(style)
    expect(c.bright).toEqual([1, 0, 0])
    expect(c.dim).toEqual(FALLBACK_COLORS.dim)
  })
})

describe('effects levels', () => {
  it('lets "reduce motion" turn moving levels into a still frame', () => {
    expect(effectiveEffects('full', false)).toBe('full')
    expect(effectiveEffects('full', true)).toBe('static')
    expect(effectiveEffects('calm', true)).toBe('static')
    expect(effectiveEffects('off', true)).toBe('off')
    // "Animate anyway" overrides the system setting, but never turns Off on.
    expect(effectiveEffects('full', true, true)).toBe('full')
    expect(effectiveEffects('off', true, true)).toBe('off')
  })

  it('makes Calm slower and eventless, Static still', () => {
    expect(CALM.timeScale).toBeLessThan(FULL.timeScale)
    expect(CALM.events).toBe(false)
    expect(STATIC).toMatchObject({ fps: 0, shimmer: 0, scanPeriod: 0, events: false })
  })
})

describe('field inputs', () => {
  it('maps an element to its panel', () => {
    document.body.innerHTML = '<nav class="binder"><button id="b"></button></nav><main class="workspace"><p id="w"></p></main><aside class="ai-panel"><textarea id="a"></textarea></aside><div id="x"></div>'
    expect(panelIndexOf(document.getElementById('b'))).toBe(0)
    expect(panelIndexOf(document.getElementById('w'))).toBe(1)
    expect(panelIndexOf(document.getElementById('a'))).toBe(2)
    expect(panelIndexOf(document.getElementById('x'))).toBe(-1)
    expect(panelIndexOf(null)).toBe(-1)
  })

  it('counts only keys that type as typing', () => {
    const k = (key: string, mods: Partial<Record<'ctrlKey' | 'metaKey' | 'altKey', boolean>> = {}) => ({ key, ctrlKey: false, metaKey: false, altKey: false, ...mods })
    expect(isTypingKey(k('a'))).toBe(true)
    expect(isTypingKey(k('Backspace'))).toBe(true)
    expect(isTypingKey(k('ArrowLeft'))).toBe(false)
    expect(isTypingKey(k('s', { ctrlKey: true }))).toBe(false)
  })

  it('delivers field events to listeners until they stop listening', () => {
    const got: FieldEvent[] = []
    const off = onFieldEvent((e) => got.push(e))
    emitFieldEvent({ kind: 'pulse', from: 'lunaris' })
    off()
    emitFieldEvent({ kind: 'heat', from: 'lunaris' })
    expect(got).toEqual([{ kind: 'pulse', from: 'lunaris' }])
  })
})
