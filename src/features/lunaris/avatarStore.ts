import { create } from 'zustand'

/**
 * Lunaris's presentation state. The AI layer only ever sets this state;
 * renderers (static portrait today, Live2D later) only ever read it.
 * That separation is what lets Live2D drop in without touching AI code.
 */
export type AvatarMood = 'idle' | 'listening' | 'thinking' | 'talking' | 'happy' | 'concerned' | 'curious' | 'focused'

interface AvatarState {
  mood: AvatarMood
  setMood: (mood: AvatarMood) => void
}

/** Current mood. Written by the AI layer, read by avatar renderers. */
export const useAvatarStore = create<AvatarState>()((set) => ({
  mood: 'idle',
  setMood: (mood) => set({ mood }),
}))
