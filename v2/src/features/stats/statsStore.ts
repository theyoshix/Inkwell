import { create } from 'zustand'
import { useProjectStore } from '@/features/project/projectStore'
import { localDay, wordsWritten } from './stats'

interface StatsState {
  /** Net words written in this project since it was opened (this app session). */
  sessionWords: number
  dialogOpen: boolean
  setDialogOpen: (open: boolean) => void
}

/**
 * Session word count and the stats dialog. The per-day log itself lives in
 * the project (`Project.writingLog`); the subscription below fills it.
 */
export const useStatsStore = create<StatsState>()((set) => ({
  sessionWords: 0,
  dialogOpen: false,
  setDialogOpen: (dialogOpen) => set({ dialogOpen }),
}))

// Every change to chapter word counts is writing: log it against today.
useProjectStore.subscribe((state, prev) => {
  if (state.project.id !== prev.project.id) {
    useStatsStore.setState({ sessionWords: 0 })
    return
  }
  const delta = wordsWritten(prev.project, state.project)
  if (!delta) return
  useStatsStore.setState((s) => ({ sessionWords: s.sessionWords + delta }))
  // Changes only the log, not chapters, so this doesn't trigger itself.
  state.logWords(localDay(), delta)
})
