import { create } from 'zustand'
import type { LinkKindInfo } from '@/domain/linkKinds'
import type { LinkPart } from '@/domain/linkSteps'

/** Whose color is being picked: one link's (or a step's of it), or a whole kind's. */
export type ColorTarget = LinkPart | { kind: LinkKindInfo['id'] }

interface LinkKindsState {
  open: boolean
  /** The link it was opened from ("New kind…" in its menu): a kind made now is given to it. */
  forLink: LinkPart | null
  /** Open the link kinds editor, optionally for a link that should take the next kind made. */
  show: (forLink?: LinkPart) => void
  close: () => void
  /** The link or kind whose color is being picked, if any. */
  coloring: ColorTarget | null
  /** Pick a color for a link or a kind of link. */
  showColor: (target: ColorTarget) => void
  closeColor: () => void
}

/** Whether the link kinds editor and the link color picker are open. */
export const useLinkKindsStore = create<LinkKindsState>()((set) => ({
  open: false,
  forLink: null,
  show: (forLink) => set({ open: true, forLink: forLink ?? null }),
  close: () => set({ open: false, forLink: null }),
  coloring: null,
  showColor: (coloring) => set({ coloring }),
  closeColor: () => set({ coloring: null }),
}))
