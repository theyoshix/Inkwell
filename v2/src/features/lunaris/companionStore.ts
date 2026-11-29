import { create } from 'zustand'
import { copyCompanion, readCompanions, STOCK_COMPANIONS, type Companion } from './companion'

const KEY = 'inkwell:companions'

interface CompanionState {
  /** The writer's own companions (stock ones aren't stored). */
  custom: Companion[]
  /** The companion in the window. */
  activeId: string
  /** Every companion: stock first, then the writer's. */
  all: () => Companion[]
  /** The companion in the window (Lunaris if the saved one is gone). */
  active: () => Companion
  setActive: (id: string) => void
  /** Make an editable copy of a companion, make it active, and return it. */
  createFrom: (id: string) => Companion
  /** Change one of the writer's companions (stock ones can't be changed). */
  update: (id: string, patch: Partial<Omit<Companion, 'id' | 'stock'>>) => void
  /** Delete one of the writer's companions; the window falls back to Lunaris if it was active. */
  remove: (id: string) => void
}

function load(): Pick<CompanionState, 'custom' | 'activeId'> {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as { custom?: unknown; activeId?: unknown }
    return { custom: readCompanions(saved.custom), activeId: typeof saved.activeId === 'string' ? saved.activeId : STOCK_COMPANIONS[0].id }
  } catch {
    return { custom: [], activeId: STOCK_COMPANIONS[0].id }
  }
}

function save(s: Pick<CompanionState, 'custom' | 'activeId'>) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ custom: s.custom, activeId: s.activeId }))
  } catch {
    // storage unavailable: changes last for this session
  }
}

/** Which companion is in the window, and the writer's own companions. Saved per machine. */
export const useCompanionStore = create<CompanionState>()((set, get) => ({
  ...load(),
  all: () => [...STOCK_COMPANIONS, ...get().custom],
  active: () => get().all().find((c) => c.id === get().activeId) ?? STOCK_COMPANIONS[0],
  setActive(activeId) {
    set({ activeId })
    save(get())
  },
  createFrom(id) {
    const from = get().all().find((c) => c.id === id) ?? STOCK_COMPANIONS[0]
    const copy = copyCompanion(from, `custom-${crypto.randomUUID().slice(0, 8)}`)
    set((s) => ({ custom: [...s.custom, copy], activeId: copy.id }))
    save(get())
    return copy
  },
  update(id, patch) {
    set((s) => ({ custom: s.custom.map((c) => (c.id === id ? { ...c, ...patch } : c)) }))
    save(get())
  },
  remove(id) {
    set((s) => ({ custom: s.custom.filter((c) => c.id !== id), activeId: s.activeId === id ? STOCK_COMPANIONS[0].id : s.activeId }))
    save(get())
  },
}))

/** The active companion, kept up to date. */
export function useActiveCompanion(): Companion {
  const activeId = useCompanionStore((s) => s.activeId)
  const custom = useCompanionStore((s) => s.custom)
  return [...STOCK_COMPANIONS, ...custom].find((c) => c.id === activeId) ?? STOCK_COMPANIONS[0]
}
