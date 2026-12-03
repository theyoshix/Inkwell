/**
 * A book's house style: American or British spelling, the Oxford comma, and
 * preferred spellings ("grey", not "gray"). Kept in the project, so it goes
 * wherever the book goes. Spelling picks the spellchecker's dictionary; the
 * rules are given to proofreading and the companion (`styleRules`); word
 * watch marks the spellings to avoid.
 */
import type { HouseStyle, PreferredSpelling, Project } from '@/domain/types'
import type { SpellLanguage } from '@/features/spellcheck/engine/types'

/** The spellchecker's dictionary for a book. */
export const spellLanguage = (project: Pick<Project, 'houseStyle'>): SpellLanguage => (project.houseStyle?.spelling === 'uk' ? 'en-GB' : 'en-US')

/** Tidy one preferred spelling: trimmed, the avoided forms without blanks, repeats or the one to use. */
export function cleanPreference(use: string, not: string[]): PreferredSpelling | null {
  const keep = use.trim().replace(/\s+/g, ' ')
  if (!keep) return null
  const avoid = [...new Set(not.map((n) => n.trim().replace(/\s+/g, ' ')).filter((n) => n && n.toLowerCase() !== keep.toLowerCase()))]
  return avoid.length ? { use: keep, not: avoid } : null
}

/** "gray, grey-ish" or "gray; grey-ish" as a list of spellings. */
export const splitSpellings = (text: string) => text.split(/[,;]/).map((s) => s.trim()).filter(Boolean)

/** The project with its house style changed; a style with nothing set is removed. */
export function setHouseStyle(project: Project, patch: Partial<HouseStyle>): Project {
  const next: HouseStyle = { ...project.houseStyle, ...patch }
  for (const k of Object.keys(next) as (keyof HouseStyle)[]) {
    const v = next[k]
    if (v === undefined || (Array.isArray(v) && v.length === 0)) delete next[k]
  }
  const { houseStyle: _old, ...rest } = project
  return Object.keys(next).length ? { ...rest, houseStyle: next } : rest
}

/** The project with a preferred spelling added (or, for a spelling already preferred, its avoided forms joined). */
export function addPreference(project: Project, use: string, not: string[]): Project {
  const pref = cleanPreference(use, not)
  if (!pref) return project
  const list = project.houseStyle?.prefer ?? []
  const same = list.findIndex((p) => p.use.toLowerCase() === pref.use.toLowerCase())
  const prefer = same < 0 ? [...list, pref] : list.map((p, i) => (i === same ? (cleanPreference(p.use, [...p.not, ...pref.not]) ?? p) : p))
  return setHouseStyle(project, { prefer })
}

/** The project without one preferred spelling. */
export function removePreference(project: Project, use: string): Project {
  const list = project.houseStyle?.prefer ?? []
  return list.some((p) => p.use === use) ? setHouseStyle(project, { prefer: list.filter((p) => p.use !== use) }) : project
}

/** The house style as instructions for a model, one rule a line; none when nothing is set. */
export function styleRules(style: HouseStyle | undefined): string[] {
  if (!style) return []
  const out: string[] = []
  if (style.spelling === 'uk') out.push('Spelling: British English (colour, realise, travelling, centre). Treat American spellings as errors.')
  if (style.spelling === 'us') out.push('Spelling: American English (color, realize, traveling, center). Treat British spellings as errors.')
  if (style.oxfordComma === true) out.push('Use the serial (Oxford) comma before "and" or "or" ending a list of three or more: "red, white, and blue".')
  if (style.oxfordComma === false) out.push('No serial (Oxford) comma before "and" or "or" ending a list: "red, white and blue".')
  if (style.prefer?.length) out.push(`Preferred spellings: ${style.prefer.map((p) => `${p.use} (not ${p.not.join(', ')})`).join('; ')}.`)
  return out
}
