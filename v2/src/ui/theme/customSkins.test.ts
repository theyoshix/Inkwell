import { describe, expect, it } from 'vitest'
import { readPrefs } from '../prefs/prefsStore'
import { findSkin, readCustomSkin, readCustomSkins, resolveSkin, safeTokenValue, skinFromFile, skinToFile, type CustomSkin } from './customSkins'
import { readability } from './readability'
import { applyTheme, THEMES } from './themes'

const mine: CustomSkin = { id: 'custom-a1', name: 'Ember', base: 'selene', tokens: { accent: '#e8b86d' }, fonts: { display: 'orbitron' } }

describe('custom skins', () => {
  it('are their base skin with the changes on top', () => {
    const skin = resolveSkin(mine)
    const selene = THEMES.find((t) => t.id === 'selene')!
    expect(skin).toMatchObject({ id: 'custom-a1', name: 'Ember', extends: 'selene', background: selene.background, canvasPattern: selene.canvasPattern })
    expect(skin.tokens.accent).toBe('#e8b86d')
    expect(skin.tokens.bg).toBe(selene.tokens.bg)
    expect(skin.fonts).toEqual({ ...selene.fonts, display: 'orbitron' })
    expect(findSkin('custom-a1', [mine]).name).toBe('Ember')
    expect(findSkin('custom-gone', [mine]).id).toBe(THEMES[0].id)
    expect(findSkin('parchment', [mine]).id).toBe('parchment')
  })

  it('keep the base skin’s shapes: data-skin names the base', () => {
    const root = { style: { setProperty: () => {}, colorScheme: '' }, dataset: {} as DOMStringMap } as unknown as HTMLElement
    applyTheme(resolveSkin(mine), root)
    expect(root.dataset).toMatchObject({ theme: 'custom-a1', skin: 'selene' })
  })

  it('keep only known tokens with safe values, fonts that exist and a built-in base', () => {
    const read = readCustomSkin({
      id: 'custom-b2',
      name: '  ',
      base: 'nope',
      tokens: { accent: '#fff', bg: 'url(https://example.com/x.png)', text: 'red; } body { display: none', glow: 'image-set("a.png" 1x)', made: '#000', border: 5 },
      fonts: { ui: 'inter', display: 'comic-sans', manuscript: 7 },
    })
    expect(read).toEqual({ id: 'custom-b2', name: 'My skin', base: THEMES[0].id, tokens: { accent: '#fff' }, fonts: { ui: 'inter' } })
    expect(readCustomSkin({ id: 'selene' })).toBeNull()
    expect(readCustomSkin('custom-c')).toBeNull()
    expect(readCustomSkins([mine, mine, null, { id: 'custom-z' }]).map((s) => s.id)).toEqual(['custom-a1', 'custom-z'])
    expect(safeTokenValue('0 6px 18px rgb(0 0 0 / 0.35)')).toBe(true)
    expect(safeTokenValue('@import "x"')).toBe(false)
    expect(safeTokenValue('a'.repeat(201))).toBe(false)
  })

  it('are saved in preferences', () => {
    const prefs = readPrefs({ getItem: (k) => (k === 'inkwell:prefs' ? JSON.stringify({ skin: 'custom-a1', customSkins: [mine, { bad: true }] }) : null) })
    expect(prefs.skin).toBe('custom-a1')
    expect(prefs.customSkins).toEqual([mine])
  })

  it('travel as files, coming back as a new skin', () => {
    const text = skinToFile(mine)
    expect(text).not.toContain('custom-a1')
    const back = skinFromFile(text)
    expect(back.id).toMatch(/^custom-/)
    expect(back.id).not.toBe('custom-a1')
    expect({ ...back, id: mine.id }).toEqual(mine)
    expect(() => skinFromFile('{')).toThrow('isn’t an Inkwell skin')
    expect(() => skinFromFile('{"format":"inkwell-skin","version":2,"skin":{}}')).toThrow('newer Inkwell')
  })
})

describe('readability', () => {
  it('passes every built-in skin', () => {
    for (const theme of THEMES) expect(readability(theme.tokens).filter((c) => !c.ok), theme.id).toEqual([])
  })

  it('flags text that is hard to read, painting glass over the background', () => {
    const selene = THEMES.find((t) => t.id === 'selene')!.tokens
    const checks = readability({ ...selene, 'text-muted': '#2a2a2a' })
    expect(checks.find((c) => c.id === 'muted-panel')).toMatchObject({ ok: false, min: 4.5 })
    expect(checks.find((c) => c.id === 'text-panel')?.ok).toBe(true)
    // A color it can't read (a gradient) isn't called unreadable.
    expect(readability({ ...selene, 'glass-panel': 'linear-gradient(#000, #111)' }).find((c) => c.id === 'text-panel')).toMatchObject({ ratio: null, ok: true })
  })
})
