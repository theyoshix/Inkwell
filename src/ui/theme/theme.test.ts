import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { FONTS, resolveFonts } from '../fonts/fonts'
import { DEFAULT_PREFS, prefsToSave, readPrefs } from '../prefs/prefsStore'
import { DEFAULT_THEME_ID, THEMES } from './themes'

const storage = (items: Record<string, string>) => ({ getItem: (k: string) => items[k] ?? null })

describe('skins', () => {
  it('Selene is the default skin, with the animated field opt-in', () => {
    expect(DEFAULT_THEME_ID).toBe('selene')
    expect(DEFAULT_PREFS.skin).toBe('selene')
    expect(DEFAULT_PREFS.effects).toBe('off')
  })

  it('theme.css first-paint values match the default skin exactly', () => {
    const css = readFileSync(new URL('../../app/theme.css', import.meta.url), 'utf8')
    const root = css.slice(css.indexOf(':root {'), css.indexOf('}', css.indexOf(':root {')))
    for (const [name, value] of Object.entries(THEMES[0].tokens)) {
      expect(root, `--${name}`).toContain(`--${name}: ${value};`)
    }
    // The base rules after :root are still there (guards against a botched edit of the token block).
    for (const rule of ['font-family: var(--font-ui);', ':focus-visible {', '::-webkit-scrollbar', "input[type='checkbox']"]) {
      expect(css).toContain(rule)
    }
  })

  it("names only fonts that exist as each skin's defaults", () => {
    for (const theme of THEMES) {
      for (const id of Object.values(theme.fonts)) expect(FONTS.some((f) => f.id === id), `${theme.id}: ${id}`).toBe(true)
    }
  })
})

describe('fonts', () => {
  it("uses the writer's choice, then the skin's, then a system font", () => {
    const skin = { ui: 'chakra-petch', display: 'orbitron', manuscript: 'literata' }
    const fonts = resolveFonts(skin, { manuscript: 'eb-garamond', ui: 'no-such-font' })
    expect(fonts.manuscript.id).toBe('eb-garamond')
    expect(fonts.ui.id).toBe('chakra-petch') // unknown override ignored
    expect(resolveFonts({ ui: 'gone', display: 'gone', manuscript: 'gone' }, {}).ui.id).toBe('system-sans')
  })
})

describe('preferences', () => {
  it('starts from defaults', () => {
    expect(readPrefs(storage({}))).toEqual(DEFAULT_PREFS)
  })

  it('keeps a skin chosen before preferences existed', () => {
    expect(readPrefs(storage({ 'inkwell:theme': 'parchment' })).skin).toBe('parchment')
  })

  it('reads saved preferences and drops malformed values', () => {
    const saved = JSON.stringify({ skin: 'midnight', effects: 'turbo', lunarisReactions: 'yes', animateAnyway: true, fonts: { ui: 'rajdhani', display: 7 }, asides: 'no', asidesOff: ['absent', 3], wordWatch: 'yes', wordWatchOff: ['adverb', 1], sentenceRhythm: 'yes', chapterTabs: 'no', overviewBar: true, outlineCompact: true, timelineWhole: 'yes', readAloudVoice: 7, readAloudRate: 40, customSkins: 'none', crashReports: 'yes', checkForUpdates: 'sometimes', comfort: { uiScale: 1.25, pageScale: 7, lineHeight: 'x' } })
    expect(readPrefs(storage({ 'inkwell:prefs': saved, 'inkwell:theme': 'parchment' }))).toEqual({
      version: 1,
      skin: 'midnight',
      customSkins: [],
      effects: 'off',
      lunarisReactions: true,
      animateAnyway: true,
      fonts: { ui: 'rajdhani' },
      skyLocation: { kind: 'timezone' },
      keybindings: {},
      asides: true,
      asidesOff: ['absent'],
      sessionWrapUp: false,
      companionNotes: false,
      companionMemory: false,
      localOnly: false,
      reviewCloudSends: false,
      canvasKeys: true,
      canvasSnap: false,
      canvasLinkFans: false,
      canvasArt: false,
      linksAs: 'faces',
      cardDetails: false,
      cardResearch: false,
      linksSort: 'order',
      entryPanelWidth: 320,
      entryPanelHeight: null,
      confirmDeletes: true,
      proseNames: 'hover',
      nameAutocomplete: true,
      wordWatch: false,
      wordWatchOff: ['adverb'],
      sentenceRhythm: false,
      railLabels: true, chapterTabs: true,
      overviewBar: true,
      outlineCompact: true,
      timelineWhole: false,
      readAloudVoice: '',
      readAloudRate: 1,
      comfort: { uiScale: 1.25, pageScale: 1, lineHeight: 1.75, letterSpacing: 0, pageWidth: 720 },
      typography: { quotes: true, dashes: true, ellipses: true, symbols: false },
      crashReports: true,
      checkForUpdates: true,
      liveCompanion: false, smallLunaris: false, smallLunarisFeet: 'socks', smallLunarisSpot: null, hushWhileTyping: false,
    })
    expect(readPrefs(storage({ 'inkwell:prefs': '{not json' }))).toEqual(DEFAULT_PREFS)
    // Sky locations: kept when well formed, the time zone otherwise.
    const sky = (v: unknown) => readPrefs(storage({ 'inkwell:prefs': JSON.stringify({ skyLocation: v }) })).skyLocation
    expect(sky({ kind: 'place', zone: 'Europe/Paris' })).toEqual({ kind: 'place', zone: 'Europe/Paris' })
    expect(sky({ kind: 'coords', lat: -33.9, lon: 151.2 })).toEqual({ kind: 'coords', lat: -33.9, lon: 151.2 })
    expect(sky({ kind: 'coords', lat: 95, lon: 0 })).toEqual({ kind: 'timezone' })
    expect(sky('Paris')).toEqual({ kind: 'timezone' })
  })

  it('saves every preference it reads back', () => {
    const prefs = { ...DEFAULT_PREFS, effects: 'calm' as const, fonts: { ui: 'rajdhani' }, skyLocation: { kind: 'place' as const, zone: 'Australia/Sydney' }, keybindings: { 'nav.quickJump': 'Ctrl+P', 'project.export': null }, asides: false, asidesOff: ['daily'], canvasKeys: false, canvasSnap: true, canvasLinkFans: true, canvasArt: true, linksAs: 'tiles' as const, cardDetails: true, linksSort: 'kind' as const, entryPanelWidth: 400, entryPanelHeight: 500, confirmDeletes: false, proseNames: 'underline' as const, nameAutocomplete: false }
    const stored = JSON.stringify(prefsToSave({ ...prefs, set: () => {} } as typeof prefs))
    expect(readPrefs(storage({ 'inkwell:prefs': stored }))).toEqual(prefs)
  })
})
