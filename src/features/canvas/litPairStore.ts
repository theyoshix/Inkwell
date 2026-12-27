/** The two cards whose line is lit on the canvas while the pointer is on their row in an entry's links. */
import { create } from 'zustand'
import type { Id } from '@/domain/types'

/** Two linked cards, either way round. */
export type LitPair = readonly [Id, Id]

/** The pair lit now, if any. */
export const useLitPairStore = create<{ pair: LitPair | null; light: (pair: LitPair | null) => void }>()((set) => ({
  pair: null,
  light: (pair) => set((s) => (s.pair?.[0] === pair?.[0] && s.pair?.[1] === pair?.[1] ? s : { pair })),
}))
