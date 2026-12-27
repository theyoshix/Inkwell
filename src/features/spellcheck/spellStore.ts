import { create } from 'zustand'
import type { Project } from '@/domain/types'
import { calendarNames } from '@/features/calendar/calendar'
import { useProjectStore } from '@/features/project/projectStore'
import { normalizeWord, tokenize } from './tokenize'

/**
 * Spellcheck settings and the word lists that sit on top of the dictionary.
 *
 * A word is accepted if the dictionary knows it, or it appears in any of:
 *   - the personal dictionary (app-wide, saved in localStorage),
 *   - the project dictionary (`project.dictionary`, saved with the project),
 *   - the codex: every word of every entry's name and aliases,
 *   - the names in the story's calendar, and the dictionaries of its own languages,
 *   - the session ignore list (forgotten on restart).
 * The extra lists are matched case-insensitively.
 */
interface SpellState {
  /** Check spelling as you type. Saved. */
  enabled: boolean
  /** Personal dictionary, shared by all projects. Saved. */
  personal: string[]
  /** "Ignore" for this session only. */
  ignored: string[]

  setEnabled: (enabled: boolean) => void
  addPersonal: (word: string) => void
  ignore: (word: string) => void
}

const SETTINGS_KEY = 'inkwell:spellcheck'

function load(): Pick<SpellState, 'enabled' | 'personal'> {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (raw) {
      const saved = JSON.parse(raw) as Partial<SpellState>
      return { enabled: saved.enabled ?? true, personal: saved.personal ?? [] }
    }
  } catch {
    // unreadable settings: use defaults
  }
  return { enabled: true, personal: [] }
}

function save({ enabled, personal }: Pick<SpellState, 'enabled' | 'personal'>) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ enabled, personal }))
  } catch {
    // storage unavailable: settings last for this session
  }
}

/** Spellcheck settings, personal dictionary and session ignore list. */
export const useSpellStore = create<SpellState>()((set, get) => ({
  ...load(),
  ignored: [],

  setEnabled(enabled) {
    set({ enabled })
    save(get())
  },
  addPersonal(word) {
    const w = normalizeWord(word)
    if (get().personal.includes(w)) return
    set({ personal: [...get().personal, w].sort() })
    save(get())
  },
  ignore(word) {
    set({ ignored: [...get().ignored, normalizeWord(word)] })
  },
}))

// ---------------------------------------------------------------------------
// Known-word set, rebuilt only when one of its inputs changes.

let cacheKey: unknown[] = []
let cacheSet = new Set<string>()

/** Lower-cased words from the codex, project dictionary, personal dictionary and ignore list. */
export function extraWords(project: Project = useProjectStore.getState().project): Set<string> {
  const { personal, ignored } = useSpellStore.getState()
  const key = [project.codex, project.calendar, project.languages, project.dictionary, personal, ignored]
  if (key.every((k, i) => k === cacheKey[i])) return cacheSet

  const words = new Set<string>()
  const add = (w: string) => words.add(normalizeWord(w).toLowerCase())
  for (const entry of Object.values(project.codex)) {
    for (const name of [entry.name, ...entry.aliases]) tokenize(name).forEach((t) => add(t.word))
  }
  for (const name of calendarNames(project.calendar)) tokenize(name).forEach((t) => add(t.word))
  for (const { words: own } of project.languages ?? []) for (const w of own) tokenize(w.word).forEach((t) => add(t.word))
  for (const list of [project.dictionary ?? [], personal, ignored]) list.forEach(add)

  cacheKey = key
  cacheSet = words
  return words
}

/** Is `word` accepted by one of the extra lists (regardless of the dictionary)? */
export function isExtraWord(word: string): boolean {
  const w = normalizeWord(word).toLowerCase()
  const extra = extraWords()
  // Possessives of known names: "Mira's" is fine if "Mira" is.
  return extra.has(w) || (w.endsWith("'s") && extra.has(w.slice(0, -2)))
}
