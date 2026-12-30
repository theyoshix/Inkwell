import { create } from 'zustand'
import type { FontRole } from '../fonts/fonts'
import { readOverrides, type KeyOverrides } from '../keys/keymap'
import { COMFORT_DEFAULTS, readComfort, type ComfortPrefs } from '../comfort/comfort'
import { readCustomSkins, type CustomSkin } from '../theme/customSkins'

/**
 * How much the animated background moves.
 * - `full`: everything, including events and reactions.
 * - `calm`: slow breathing only, no random events.
 * - `static`: one still frame (also forced by the OS "reduce motion" setting).
 * - `off`: no shader at all; a plain background from the skin's colors.
 */
export type EffectsLevel = 'full' | 'calm' | 'static' | 'off'

/**
 * The effects level actually used: the writer's choice, except that the OS
 * "reduce motion" setting (Windows: Animation effects off) turns anything
 * moving into a still frame, unless the writer chose to animate anyway.
 */
export function effectiveEffects(chosen: EffectsLevel, reducedMotion: boolean, animateAnyway = false): EffectsLevel {
  if (chosen === 'off') return 'off'
  return reducedMotion && !animateAnyway ? 'static' : chosen
}

/** Whether the OS asks apps to reduce motion right now. */
export function systemReducesMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

/**
 * Where the sky is seen from (Selene's sun and moon). Stays on this machine:
 * nothing is looked up or sent anywhere.
 * - `timezone`: the principal city of the system's time zone (the default).
 * - `place`: a time zone's city the writer picked (see ui/sky/places.ts).
 * - `coords`: latitude and longitude the writer typed.
 */
export type SkyLocationPref = { kind: 'timezone' } | { kind: 'place'; zone: string } | { kind: 'coords'; lat: number; lon: number }

/** Appearance preferences. Saved per machine, never in a project. */
export interface Prefs {
  version: 1
  /** Skin id (see themes.ts), built-in or one of `customSkins`. */
  skin: string
  /** Skins the writer made in the skin editor (see theme/customSkins.ts). */
  customSkins: CustomSkin[]
  effects: EffectsLevel
  /** Lunaris's moods ripple through the background field. */
  lunarisReactions: boolean
  /** Keep the field moving even when the OS asks apps to reduce motion. */
  animateAnyway: boolean
  /** The writer's font choices; a role left out uses the skin's default. */
  fonts: Partial<Record<FontRole, string>>
  /** Where the sky is seen from. */
  skyLocation: SkyLocationPref
  /** Shortcut changes from the defaults (see ui/keys/keymap.ts); null = unbound. */
  keybindings: KeyOverrides
  /** The companion may speak up while you write (asides; see features/ai/asides.ts). */
  asides: boolean
  /** Opt-in: leaving a chapter changed today brings a two-line summary of the changes (features/wrapUp). */
  sessionWrapUp: boolean
  /** Opt-in: the companion is given the plot grid's notes and the linked canvas notes for the open chapter (features/ai/context). */
  companionNotes: boolean
  /** Opt-in: the companion can remember things you ask her to, and is given them when she answers (features/memory). */
  companionMemory: boolean
  /** Requests to cloud models are blocked; only this computer or the writer's own network (features/ai/providers/sendGate.ts). */
  localOnly: boolean
  /** Each request to a cloud model is shown to the writer first, to send or not (features/ai/sendReview). */
  reviewCloudSends: boolean
  /** Kinds of aside turned off, by id. */
  asidesOff: string[]
  /** Move around the canvas with W A S D / arrows, Shift and Q / E. */
  canvasKeys: boolean
  /** Opt-in: cards line up with each other as they're dragged on the canvas (features/canvas/snapping.ts). */
  canvasSnap: boolean
  /** Every link between two cards fanned out on the canvas, rather than only the top one (features/canvas/linkFan.ts). */
  canvasLinkFans: boolean
  /** Opt-in: a slice of an entry's art on its canvas card. */
  canvasArt: boolean
  /** An entry's links as small portraits, rows, or tiles side by side (features/codex/DossierLinks.tsx). */
  linksAs: 'faces' | 'list' | 'tiles'
  /** An entry's details, unfolded on its card; opening them on one opens them on the next. */
  cardDetails: boolean
  /** The research attached to an entry, unfolded on its card. */
  cardResearch: boolean
  /** How an entry's links are ordered: as they were made, by chapters together, or by kind of link. */
  linksSort: 'order' | 'together' | 'kind'
  /** How wide an entry's panel is beside the canvas, in px (see ENTRY_PANEL). */
  entryPanelWidth: number
  /** How tall it is, in px, once it's been dragged; null while it's as tall as what's in it. */
  entryPanelHeight: number | null
  /** Ask before deleting things undo can bring back (chapters, entries, notes). */
  confirmDeletes: boolean
  /** Codex names in the prose: not marked, shown on hover, or always faintly underlined. */
  proseNames: ProseNames
  /** Complete codex names as you type (Tab accepts). */
  nameAutocomplete: boolean
  /** Opt-in: mark watched words, adverbs, overused words and repeated openings in the chapter (features/wordwatch). */
  wordWatch: boolean
  /** Kinds of word-watch mark turned off, by id (see WATCH_KINDS). */
  wordWatchOff: string[]
  /** Opt-in: every sentence's length as a bar beside the page (features/rhythm). */
  sentenceRhythm: boolean
  /** Tabs over the writing page for the chapters opened this session (features/tabs). */
  chapterTabs: boolean
  /** Opt-in: a bar beside the page marking scene breaks, comments, issues, search hits and a character's appearances (features/overview). */
  overviewBar: boolean
  /** Names beside the icons on the left rail (hidden in a narrow window; app/Rail.tsx). */
  railLabels: boolean
  /** The outline with one line for each chapter: its title and synopsis side by side. */
  outlineCompact: boolean
  /** The timeline narrowed to fit every chapter side by side. */
  timelineWhole: boolean
  /** The voice that reads aloud, by its voiceURI; '' for the system's choice (features/readAloud). */
  readAloudVoice: string
  /** How fast it reads: 1 is the voice's usual speed. */
  readAloudRate: number
  /** Interface size and how the page's text is set (ui/comfort). */
  comfort: ComfortPrefs
  /** Typography as you type, by kind (features/editor/typography.ts). */
  typography: TypographyPrefs
  /** Keep reports of errors on this computer, to save and send if you choose (features/crashReports). Never sent by Inkwell. */
  crashReports: boolean
  /** Ask GitHub for a newer version as soon as the desktop app starts (features/updates). Installs only when the writer says so. */
  checkForUpdates: boolean
  /** Test: draw Lunaris with her Vis Anima model instead of her picture (features/lunaris/live). Off by default. */
  liveCompanion: boolean
  /** Opt-in: small Lunaris in pixels, sitting somewhere in the window (features/smallLunaris). */
  smallLunaris: boolean
  /** What she has on her feet. */
  smallLunarisFeet: SmallLunarisFeet
  /** Where the writer put her; null for her usual place. */
  smallLunarisSpot: SmallLunarisSpot | null
  /** Opt-in: everything but the page fades while the writer types (features/hush). */
  hushWhileTyping: boolean
}

/** Small Lunaris's feet: paw socks, bare, or one or the other by the day. */
export type SmallLunarisFeet = 'socks' | 'bare' | 'either'

/** A place in the window: px from one side, and up from the bottom. */
export interface SmallLunarisSpot {
  side: 'left' | 'right'
  x: number
  up: number
}

/** A saved place, or null if it's missing or malformed. */
function readSpot(v: unknown): SmallLunarisSpot | null {
  const o = v && typeof v === 'object' ? (v as Record<string, unknown>) : {}
  const ok = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n)
  return (o.side === 'left' || o.side === 'right') && ok(o.x) && ok(o.up) ? { side: o.side, x: o.x, up: o.up } : null
}

/** Which typography changes happen as you type. */
export interface TypographyPrefs {
  /** "Straight" quotes become “curly” ones. */
  quotes: boolean
  /** Two hyphens become an em dash. */
  dashes: boolean
  /** Three dots become an ellipsis. */
  ellipses: boolean
  /** Arrows, ©, ½, ± and the like. */
  symbols: boolean
}
const TYPOGRAPHY_DEFAULTS: TypographyPrefs = { quotes: true, dashes: true, ellipses: true, symbols: false }

/** Saved typography choices, each kind falling back to its default. */
function readTypography(v: unknown): TypographyPrefs {
  const o = v && typeof v === 'object' ? (v as Record<string, unknown>) : {}
  const pick = (k: keyof TypographyPrefs) => (typeof o[k] === 'boolean' ? (o[k] as boolean) : TYPOGRAPHY_DEFAULTS[k])
  return { quotes: pick('quotes'), dashes: pick('dashes'), ellipses: pick('ellipses'), symbols: pick('symbols') }
}

/** The entry panel's width beside the canvas, in px: as it comes, and as far as it can be dragged either way; and the least height it can have. */
export const ENTRY_PANEL = { usual: 320, least: 300, most: 720, shortest: 220 } as const

/** A width the entry panel can have, nearest to the one given. */
export function entryPanelWidth(px: unknown): number {
  return typeof px === 'number' && Number.isFinite(px) ? Math.round(Math.min(ENTRY_PANEL.most, Math.max(ENTRY_PANEL.least, px))) : ENTRY_PANEL.usual
}

/** How visible codex names are in the prose. */
export type ProseNames = 'off' | 'hover' | 'underline'
const PROSE_NAMES: ProseNames[] = ['off', 'hover', 'underline']

interface PrefsState extends Prefs {
  /** Change some preferences and save them. */
  set: (patch: Partial<Omit<Prefs, 'version'>>) => void
  /** Clear a font override so the role follows the skin again. */
  resetFont: (role: FontRole) => void
}

const KEY = 'inkwell:prefs'
const LEGACY_THEME_KEY = 'inkwell:theme'
const EFFECTS: EffectsLevel[] = ['full', 'calm', 'static', 'off']

/** Defaults for a first launch. The field is opt-in: Hexshield reads best with effects off. */
export const DEFAULT_PREFS: Prefs = { version: 1, skin: 'selene', customSkins: [], effects: 'off', lunarisReactions: true, animateAnyway: false, fonts: {}, skyLocation: { kind: 'timezone' }, keybindings: {}, asides: true, asidesOff: [], sessionWrapUp: false, companionNotes: false, companionMemory: false, localOnly: false, reviewCloudSends: false, canvasKeys: true, canvasSnap: false, canvasLinkFans: false, canvasArt: false, linksAs: 'faces', cardDetails: false, cardResearch: false, linksSort: 'order', entryPanelWidth: ENTRY_PANEL.usual, entryPanelHeight: null, confirmDeletes: true, proseNames: 'hover', nameAutocomplete: true, wordWatch: false, wordWatchOff: [], sentenceRhythm: false, chapterTabs: true, overviewBar: false, railLabels: true, outlineCompact: false, timelineWhole: false, readAloudVoice: '', readAloudRate: 1, comfort: COMFORT_DEFAULTS, typography: TYPOGRAPHY_DEFAULTS, crashReports: true, checkForUpdates: true, liveCompanion: false, smallLunaris: false, smallLunarisFeet: 'socks', smallLunarisSpot: null, hushWhileTyping: false }

/** A saved sky location, or the default if it's missing or malformed. */
function readSkyLocation(v: unknown): SkyLocationPref {
  const o = v && typeof v === 'object' ? (v as Record<string, unknown>) : {}
  if (o.kind === 'place' && typeof o.zone === 'string') return { kind: 'place', zone: o.zone }
  const ok = (n: unknown, max: number): n is number => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) <= max
  if (o.kind === 'coords' && ok(o.lat, 90) && ok(o.lon, 180)) return { kind: 'coords', lat: o.lat, lon: o.lon }
  return { kind: 'timezone' }
}

/**
 * Read saved preferences, tolerating anything malformed, and carry over the
 * skin chosen before preferences existed (`inkwell:theme`).
 */
export function readPrefs(storage: Pick<Storage, 'getItem'>): Prefs {
  let saved: Partial<Prefs> = {}
  try {
    saved = JSON.parse(storage.getItem(KEY) ?? '{}') ?? {}
  } catch {
    saved = {}
  }
  let legacySkin: string | null = null
  try {
    legacySkin = storage.getItem(LEGACY_THEME_KEY)
  } catch {
    // storage unavailable
  }
  const fonts = saved.fonts && typeof saved.fonts === 'object' ? saved.fonts : {}
  return {
    version: 1,
    skin: typeof saved.skin === 'string' ? saved.skin : (legacySkin ?? DEFAULT_PREFS.skin),
    customSkins: readCustomSkins(saved.customSkins),
    effects: EFFECTS.includes(saved.effects as EffectsLevel) ? (saved.effects as EffectsLevel) : DEFAULT_PREFS.effects,
    lunarisReactions: typeof saved.lunarisReactions === 'boolean' ? saved.lunarisReactions : DEFAULT_PREFS.lunarisReactions,
    animateAnyway: typeof saved.animateAnyway === 'boolean' ? saved.animateAnyway : DEFAULT_PREFS.animateAnyway,
    fonts: Object.fromEntries(Object.entries(fonts).filter(([, v]) => typeof v === 'string')) as Prefs['fonts'],
    skyLocation: readSkyLocation(saved.skyLocation),
    keybindings: readOverrides(saved.keybindings),
    asides: typeof saved.asides === 'boolean' ? saved.asides : DEFAULT_PREFS.asides,
    sessionWrapUp: typeof saved.sessionWrapUp === 'boolean' ? saved.sessionWrapUp : DEFAULT_PREFS.sessionWrapUp,
    companionNotes: typeof saved.companionNotes === 'boolean' ? saved.companionNotes : DEFAULT_PREFS.companionNotes,
    companionMemory: typeof saved.companionMemory === 'boolean' ? saved.companionMemory : DEFAULT_PREFS.companionMemory,
    localOnly: typeof saved.localOnly === 'boolean' ? saved.localOnly : DEFAULT_PREFS.localOnly,
    reviewCloudSends: typeof saved.reviewCloudSends === 'boolean' ? saved.reviewCloudSends : DEFAULT_PREFS.reviewCloudSends,
    canvasKeys: typeof saved.canvasKeys === 'boolean' ? saved.canvasKeys : DEFAULT_PREFS.canvasKeys,
    canvasSnap: typeof saved.canvasSnap === 'boolean' ? saved.canvasSnap : DEFAULT_PREFS.canvasSnap,
    canvasLinkFans: typeof saved.canvasLinkFans === 'boolean' ? saved.canvasLinkFans : DEFAULT_PREFS.canvasLinkFans,
    canvasArt: typeof saved.canvasArt === 'boolean' ? saved.canvasArt : DEFAULT_PREFS.canvasArt,
    linksAs: saved.linksAs === 'tiles' || saved.linksAs === 'list' ? saved.linksAs : 'faces',
    cardDetails: typeof saved.cardDetails === 'boolean' ? saved.cardDetails : DEFAULT_PREFS.cardDetails,
    cardResearch: typeof saved.cardResearch === 'boolean' ? saved.cardResearch : DEFAULT_PREFS.cardResearch,
    linksSort: saved.linksSort === 'together' || saved.linksSort === 'kind' ? saved.linksSort : 'order',
    entryPanelWidth: entryPanelWidth(saved.entryPanelWidth),
    entryPanelHeight: typeof saved.entryPanelHeight === 'number' && Number.isFinite(saved.entryPanelHeight) ? Math.max(ENTRY_PANEL.shortest, saved.entryPanelHeight) : null,
    confirmDeletes: typeof saved.confirmDeletes === 'boolean' ? saved.confirmDeletes : DEFAULT_PREFS.confirmDeletes,
    nameAutocomplete: typeof saved.nameAutocomplete === 'boolean' ? saved.nameAutocomplete : DEFAULT_PREFS.nameAutocomplete,
    proseNames: PROSE_NAMES.includes(saved.proseNames as ProseNames) ? (saved.proseNames as ProseNames) : DEFAULT_PREFS.proseNames,
    asidesOff: Array.isArray(saved.asidesOff) ? saved.asidesOff.filter((k): k is string => typeof k === 'string') : [],
    wordWatch: typeof saved.wordWatch === 'boolean' ? saved.wordWatch : DEFAULT_PREFS.wordWatch,
    chapterTabs: typeof saved.chapterTabs === 'boolean' ? saved.chapterTabs : DEFAULT_PREFS.chapterTabs,
    sentenceRhythm: typeof saved.sentenceRhythm === 'boolean' ? saved.sentenceRhythm : DEFAULT_PREFS.sentenceRhythm,
    overviewBar: typeof saved.overviewBar === 'boolean' ? saved.overviewBar : DEFAULT_PREFS.overviewBar,
    railLabels: typeof saved.railLabels === 'boolean' ? saved.railLabels : DEFAULT_PREFS.railLabels,
    outlineCompact: typeof saved.outlineCompact === 'boolean' ? saved.outlineCompact : DEFAULT_PREFS.outlineCompact,
    timelineWhole: typeof saved.timelineWhole === 'boolean' ? saved.timelineWhole : DEFAULT_PREFS.timelineWhole,
    readAloudVoice: typeof saved.readAloudVoice === 'string' ? saved.readAloudVoice : DEFAULT_PREFS.readAloudVoice,
    readAloudRate: typeof saved.readAloudRate === 'number' && saved.readAloudRate >= 0.5 && saved.readAloudRate <= 2 ? saved.readAloudRate : DEFAULT_PREFS.readAloudRate,
    comfort: readComfort(saved.comfort),
    wordWatchOff: Array.isArray(saved.wordWatchOff) ? saved.wordWatchOff.filter((k): k is string => typeof k === 'string') : [],
    typography: readTypography(saved.typography),
    crashReports: typeof saved.crashReports === 'boolean' ? saved.crashReports : DEFAULT_PREFS.crashReports,
    checkForUpdates: typeof saved.checkForUpdates === 'boolean' ? saved.checkForUpdates : DEFAULT_PREFS.checkForUpdates,
    liveCompanion: typeof saved.liveCompanion === 'boolean' ? saved.liveCompanion : DEFAULT_PREFS.liveCompanion,
    smallLunaris: typeof saved.smallLunaris === 'boolean' ? saved.smallLunaris : DEFAULT_PREFS.smallLunaris,
    smallLunarisFeet: saved.smallLunarisFeet === 'bare' || saved.smallLunarisFeet === 'either' ? saved.smallLunarisFeet : 'socks',
    smallLunarisSpot: readSpot(saved.smallLunarisSpot),
    hushWhileTyping: typeof saved.hushWhileTyping === 'boolean' ? saved.hushWhileTyping : DEFAULT_PREFS.hushWhileTyping,
  }
}

function load(): Prefs {
  try {
    return readPrefs(localStorage)
  } catch {
    return DEFAULT_PREFS
  }
}

/**
 * Just the saved fields of the store's state (not its methods). Typed as a
 * whole `Prefs`, so a new preference can't be forgotten here: leaving one
 * out is a type error.
 */
export function prefsToSave(p: Prefs): Prefs {
  const { version, skin, customSkins, effects, lunarisReactions, animateAnyway, fonts, skyLocation, keybindings, asides, asidesOff, sessionWrapUp, companionNotes, companionMemory, localOnly, reviewCloudSends, canvasKeys, canvasSnap, canvasLinkFans, canvasArt, linksAs, cardDetails, cardResearch, linksSort, entryPanelWidth, entryPanelHeight, confirmDeletes, proseNames, nameAutocomplete, wordWatch, wordWatchOff, sentenceRhythm, chapterTabs, overviewBar, railLabels, outlineCompact, timelineWhole, readAloudVoice, readAloudRate, comfort, typography, crashReports, checkForUpdates, liveCompanion, smallLunaris, smallLunarisFeet, smallLunarisSpot, hushWhileTyping } = p
  return { version, skin, customSkins, effects, lunarisReactions, animateAnyway, fonts, skyLocation, keybindings, asides, asidesOff, sessionWrapUp, companionNotes, companionMemory, localOnly, reviewCloudSends, canvasKeys, canvasSnap, canvasLinkFans, canvasArt, linksAs, cardDetails, cardResearch, linksSort, entryPanelWidth, entryPanelHeight, confirmDeletes, proseNames, nameAutocomplete, wordWatch, wordWatchOff, sentenceRhythm, chapterTabs, overviewBar, railLabels, outlineCompact, timelineWhole, readAloudVoice, readAloudRate, comfort, typography, crashReports, checkForUpdates, liveCompanion, smallLunaris, smallLunarisFeet, smallLunarisSpot, hushWhileTyping }
}

function save(p: Prefs) {
  try {
    localStorage.setItem(KEY, JSON.stringify(prefsToSave(p)))
  } catch {
    // storage unavailable: preferences still apply for this session
  }
}

/**
 * Appearance preferences: skin, background effects, Lunaris reactions and
 * fonts. The future Settings dialog edits this store; until then the app menu does.
 */
export const usePrefsStore = create<PrefsState>()((set, get) => ({
  ...load(),
  set(patch) {
    set(patch)
    save(get())
  },
  resetFont(role) {
    const { [role]: _removed, ...rest } = get().fonts
    set({ fonts: rest })
    save(get())
  },
}))
