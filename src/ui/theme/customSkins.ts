/**
 * The writer's own skins: a built-in skin to start from plus the tokens and
 * fonts they changed. Saved in preferences (per machine), shared as small
 * `.inkwell-skin.json` files, and made into a full skin by `resolveSkin`.
 */
import { FONTS, type FontRole } from '../fonts/fonts'
import { findTheme, THEMES, type ThemeDefinition, type ThemeTokens, type TokenName } from './themes'

/** A skin the writer made. */
export interface CustomSkin {
  /** `custom-…`, never a built-in skin's id. */
  id: string
  name: string
  /** The built-in skin it's made from: its shapes, background and canvas come along. */
  base: string
  /** The tokens changed from the base skin. */
  tokens: Partial<ThemeTokens>
  /** The fonts changed from the base skin's defaults. */
  fonts: Partial<Record<FontRole, string>>
}

/** Every token name, for checking saved and imported skins. */
export const TOKEN_NAMES = Object.keys(THEMES[0].tokens) as TokenName[]

const ROLES: FontRole[] = ['ui', 'display', 'manuscript']
const NAME_MAX = 60
const VALUE_MAX = 200

/** A fresh id for a new skin. */
export const newSkinId = () => `custom-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

/**
 * Whether a token value is safe to apply: short, one line, and never fetches
 * anything (no `url()`, `image()`, `@import`), so a shared skin can't reach
 * the network or break out of its property.
 */
export function safeTokenValue(value: unknown): value is string {
  if (typeof value !== 'string' || !value.trim() || value.length > VALUE_MAX) return false
  return !/url\s*\(|image(-set)?\s*\(|@import|[;{}<>\n\r\\]/i.test(value)
}

/**
 * A custom skin read from preferences or a file, keeping only what's valid:
 * known tokens with safe values, fonts that exist, a built-in base.
 * @returns null when it isn't a skin at all.
 */
export function readCustomSkin(v: unknown): CustomSkin | null {
  if (!v || typeof v !== 'object') return null
  const o = v as Record<string, unknown>
  if (typeof o.id !== 'string' || !o.id.startsWith('custom-')) return null
  const base = typeof o.base === 'string' && THEMES.some((t) => t.id === o.base) ? o.base : THEMES[0].id
  const rawTokens = o.tokens && typeof o.tokens === 'object' ? (o.tokens as Record<string, unknown>) : {}
  const tokens: Partial<ThemeTokens> = {}
  for (const name of TOKEN_NAMES) if (safeTokenValue(rawTokens[name])) tokens[name] = (rawTokens[name] as string).trim()
  const rawFonts = o.fonts && typeof o.fonts === 'object' ? (o.fonts as Record<string, unknown>) : {}
  const fonts: CustomSkin['fonts'] = {}
  for (const role of ROLES) {
    const id = rawFonts[role]
    if (typeof id === 'string' && FONTS.some((f) => f.id === id)) fonts[role] = id
  }
  const name = typeof o.name === 'string' && o.name.trim() ? o.name.trim().slice(0, NAME_MAX) : 'My skin'
  return { id: o.id, name, base, tokens, fonts }
}

/** The saved custom skins, skipping anything malformed or repeated. */
export function readCustomSkins(v: unknown): CustomSkin[] {
  if (!Array.isArray(v)) return []
  const seen = new Set<string>()
  const out: CustomSkin[] = []
  for (const item of v) {
    const skin = readCustomSkin(item)
    if (skin && !seen.has(skin.id)) {
      seen.add(skin.id)
      out.push(skin)
    }
  }
  return out
}

/** A custom skin as a full skin: the base with the changes on top. */
export function resolveSkin(skin: CustomSkin): ThemeDefinition {
  const base = findTheme(skin.base)
  return {
    ...base,
    id: skin.id,
    name: skin.name,
    tagline: `Your skin, made from ${base.name}`,
    extends: base.id,
    tokens: { ...base.tokens, ...skin.tokens },
    fonts: { ...base.fonts, ...skin.fonts },
  }
}

/** A skin by id among the built-in and custom ones, falling back to the default. */
export function findSkin(id: string, custom: readonly CustomSkin[]): ThemeDefinition {
  const mine = custom.find((s) => s.id === id)
  return mine ? resolveSkin(mine) : findTheme(id)
}

/** The file format for sharing a skin. */
interface SkinFile {
  format: 'inkwell-skin'
  version: 1
  skin: Omit<CustomSkin, 'id'>
}

/** A skin as the text of a `.inkwell-skin.json` file. */
export function skinToFile(skin: CustomSkin): string {
  const { id: _id, ...rest } = skin
  const file: SkinFile = { format: 'inkwell-skin', version: 1, skin: rest }
  return `${JSON.stringify(file, null, 2)}\n`
}

/**
 * Read a shared skin file as a new skin (with a new id).
 * @throws when the text isn't an Inkwell skin.
 */
export function skinFromFile(text: string): CustomSkin {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error('This file isn’t an Inkwell skin.')
  }
  const o = parsed as Partial<SkinFile> | null
  if (!o || o.format !== 'inkwell-skin' || typeof o.skin !== 'object') throw new Error('This file isn’t an Inkwell skin.')
  if (o.version !== 1) throw new Error('This skin was made by a newer Inkwell.')
  const skin = readCustomSkin({ ...o.skin, id: newSkinId() })
  if (!skin) throw new Error('This file isn’t an Inkwell skin.')
  return skin
}
