/**
 * The languages a book can be spellchecked in: the dictionaries that come
 * with Inkwell, and any the writer adds (`own:` and the dictionary's id).
 * English has two dictionaries, picked by the house style's spelling.
 */
import type { BuiltinLanguage, SpellLanguage } from './engine/types'

/** A dictionary that comes with Inkwell. */
export interface BuiltinDictionary {
  code: BuiltinLanguage
  /** In English, e.g. "Portuguese (Brazil)". */
  name: string
  /** What it's called in its own language, e.g. "português do Brasil". */
  native: string
  /** Where the word list comes from, and its license. */
  credit: string
}

/** The dictionaries that come with Inkwell, English first. */
export const BUILTIN_DICTIONARIES: readonly BuiltinDictionary[] = [
  { code: 'en-US', name: 'English (American)', native: 'English', credit: 'SCOWL (wordlist.sourceforge.net), MIT and BSD' },
  { code: 'en-GB', name: 'English (British)', native: 'English', credit: 'SCOWL (wordlist.sourceforge.net), MIT and BSD' },
  { code: 'ca', name: 'Catalan', native: 'català', credit: 'Softcatalà, LGPL 2.1 or later' },
  { code: 'da', name: 'Danish', native: 'dansk', credit: 'Stavekontrolden (Foreningen for frit tilgængelige sprogværktøjer), MPL 1.1' },
  { code: 'nl', name: 'Dutch', native: 'Nederlands', credit: 'OpenTaal, BSD 3-Clause' },
  { code: 'fr', name: 'French', native: 'français', credit: 'Olivier R. (Grammalecte), MPL 2.0' },
  { code: 'pl', name: 'Polish', native: 'polski', credit: 'Polish OpenOffice.org project (Marek Futrega), MPL' },
  { code: 'pt-BR', name: 'Portuguese (Brazil)', native: 'português do Brasil', credit: 'VERO (Raimundo Moura and team), MPL' },
  { code: 'pt-PT', name: 'Portuguese (Portugal)', native: 'português europeu', credit: 'Natura, Universidade do Minho, MPL 1.1' },
  { code: 'ru', name: 'Russian', native: 'русский', credit: 'Alexander I. Lebedev, BSD 3-Clause' },
  { code: 'es', name: 'Spanish', native: 'español', credit: 'RLA-ES, MPL 1.1 or later' },
  { code: 'sv', name: 'Swedish', native: 'svenska', credit: 'Göran Andersson, LGPL 3.0' },
]

/** Whether `code` is a dictionary that comes with Inkwell. */
export const isBuiltin = (code: string): code is BuiltinLanguage => BUILTIN_DICTIONARIES.some((d) => d.code === code)

/** Whether a language is English (either spelling). */
export const isEnglish = (lang: SpellLanguage) => lang === 'en-US' || lang === 'en-GB'

/**
 * The locale an added dictionary's id begins with: `de_DE_frami` → `de-DE`,
 * `eo` → `eo`; null if it doesn't look like one (`my_words` isn't Burmese).
 */
export function localeOf(id: string): string | null {
  const m = /^([a-z]{2,3})(?:[_-]([a-z]{2}|\d{3})(?=$|[_\-.])|$)/i.exec(id)
  if (!m) return null
  const tag = m[2] ? `${m[1].toLowerCase()}-${m[2].toUpperCase()}` : m[1].toLowerCase()
  try {
    return Intl.getCanonicalLocales(tag)[0] ?? null
  } catch {
    return null
  }
}

/** An added dictionary's name from its id: `de_DE_frami` → "German (Germany)"; the id itself if it names no language. */
export function ownDictionaryName(id: string): string {
  const locale = localeOf(id)
  if (!locale) return id
  try {
    const name = new Intl.DisplayNames(['en'], { type: 'language', languageDisplay: 'standard', fallback: 'none' }).of(locale)
    return name ?? id
  } catch {
    return id
  }
}

/** A language's name, e.g. "French" or (for an added dictionary) "German (Germany)". */
export function languageName(lang: SpellLanguage): string {
  if (lang.startsWith('own:')) return ownDictionaryName(lang.slice(4))
  return BUILTIN_DICTIONARIES.find((d) => d.code === lang)?.name ?? lang
}
