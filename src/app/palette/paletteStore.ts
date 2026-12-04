import { create } from 'zustand'

/** How many recently run commands float to the top of an empty palette. */
const RECENT_MAX = 5

interface PaletteState {
  /** The palette is showing. */
  open: boolean
  /** Ids of commands run lately, newest first (this session only). */
  recent: string[]
  setOpen: (open: boolean) => void
  /** Note a command as just run. */
  remember: (id: string) => void
}

/** The command palette's open state and recent commands. Never saved. */
export const usePaletteStore = create<PaletteState>()((set) => ({
  open: false,
  recent: [],
  setOpen: (open) => set({ open }),
  remember: (id) => set((s) => ({ recent: [id, ...s.recent.filter((r) => r !== id)].slice(0, RECENT_MAX) })),
}))
