import { create } from 'zustand'
import type { OwnStructure, OwnStructureId } from '@/domain/types'
import { readStructures } from './ownStructures'

interface StructureState {
  /** The dialog is open. */
  open: boolean
  /** The structure being edited in it, or null for the list. */
  editing: OwnStructureId | null
  /** The writer's structures kept on this computer, offered in every book. */
  kept: OwnStructure[]
  /** Open the dialog on the list. */
  show: () => void
  /** Open the dialog on one of the writer's own structures. */
  edit: (id: OwnStructureId) => void
  close: () => void
  /** Keep a structure for other books, or bring the kept copy up to date. */
  keep: (structure: OwnStructure) => void
  /** Stop offering a structure to other books. Books already using it keep theirs. */
  forget: (id: OwnStructureId) => void
}

const KEY = 'inkwell:structures'

function load(): OwnStructure[] {
  try {
    return readStructures(JSON.parse(localStorage.getItem(KEY) ?? '[]'))
  } catch {
    return []
  }
}

function save(kept: OwnStructure[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(kept))
  } catch {
    // storage full or unavailable: they last until the app closes
  }
}

/** The story structures dialog, and the writer's structures kept for every book. */
export const useStructureStore = create<StructureState>()((set, get) => ({
  open: false,
  editing: null,
  kept: load(),
  show: () => set({ open: true, editing: null }),
  edit: (editing) => set({ open: true, editing }),
  close: () => set({ open: false, editing: null }),
  keep(structure) {
    const { kept } = get()
    const next = kept.some((s) => s.id === structure.id) ? kept.map((s) => (s.id === structure.id ? structure : s)) : [...kept, structure]
    set({ kept: next })
    save(next)
  },
  forget(id) {
    const next = get().kept.filter((s) => s.id !== id)
    set({ kept: next })
    save(next)
  },
}))
