/** The small list beside a line on the canvas: which two cards it's about, and where it is. */
import { create } from 'zustand'
import type { Id, Relationship } from '@/domain/types'

/** Two linked cards and the line drawn for them. */
export interface PairLine {
  from: Id
  to: Id
  line: Id
}

/** The two cards whose links are being shown. */
export interface OpenPair {
  from: Id
  to: Id
  /** Their line, selected on the canvas while the list is open. */
  line?: Id
  /** Other pairs whose lines run through the same spot. */
  also?: PairLine[]
  /** Where on the screen it was asked for. */
  x: number
  y: number
  /** Straight to saying what else links them (a line was just drawn between linked cards). */
  adding?: boolean
  /** Straight to saying how this link changes later. */
  changing?: Id
  /** The points that line was drawn between. */
  sides?: Pick<Relationship, 'fromSide' | 'toSide'>
}

/** The pair shown beside its line, if any. */
export const useLinkPairStore = create<{ pair: OpenPair | null; show: (pair: OpenPair) => void; close: () => void }>()((set) => ({
  pair: null,
  show: (pair) => set({ pair }),
  close: () => set({ pair: null }),
}))
