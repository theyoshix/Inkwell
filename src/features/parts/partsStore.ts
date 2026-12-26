import { create } from 'zustand'
import type { Id } from '@/domain/types'

interface PartsState {
  /** Parts folded away in the binder and the outline. */
  folded: ReadonlySet<Id>
  toggle: (partId: Id) => void
}

/** Which parts are folded, for this session. */
export const usePartsStore = create<PartsState>()((set) => ({
  folded: new Set(),
  toggle: (partId) =>
    set((s) => {
      const folded = new Set(s.folded)
      if (!folded.delete(partId)) folded.add(partId)
      return { folded }
    }),
}))
