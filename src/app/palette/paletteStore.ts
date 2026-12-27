import { create } from 'zustand'

/** How many recently run commands float to the top of an empty palette. */
const RECENT_MAX = 5

interface PaletteState {
  /** The palette is showing. */
  open: boolean
  /** Ids of commands run lately, newest first (kept between launches: names of commands, nothing of the book's). */
  recent: string[]
  setOpen: (open: boolean) => void
  /** Note a command as just run. */
  remember: (id: string) => void
}

const KEY = 'inkwell:palette-recent'

function saved(): string[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(list) ? list.filter((id) => typeof id === 'string').slice(0, RECENT_MAX) : []
  } catch {
    return []
  }
}

/** The command palette's open state and recent commands. */
export const usePaletteStore = create<PaletteState>()((set, get) => ({
  open: false,
  recent: saved(),
  setOpen: (open) => set({ open }),
  remember: (id) => {
    // Chapters and entries have the visited list.
    if (/^(chapter|entry):/.test(id)) return
    set((s) => ({ recent: [id, ...s.recent.filter((r) => r !== id)].slice(0, RECENT_MAX) }))
    try {
      localStorage.setItem(KEY, JSON.stringify(get().recent))
    } catch {
      // storage unavailable: kept for this session
    }
  },
}))
