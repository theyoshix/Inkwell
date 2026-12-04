/**
 * Turns the real sky and today's writing into the sky the app shows: the moon
 * is always tonight's real moon (title-bar sigil, Moonfield), and the stars
 * fill in as you write toward your daily goal (or toward 1,000 words without
 * one). Imported once by the app shell.
 */
import type { Project } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { lunarPhase, phaseName, useSkyStore } from '@/ui'
import { localDay } from './stats'

/** Words that fill the sky when there's no daily goal. */
const FILL_WITHOUT_GOAL = 1000

/** The sky for a project at a moment (exported for tests). */
export function skyFor(project: Project, now: Date): { phase: number; fill: number; caption: string } {
  const written = Math.max(0, project.writingLog?.[localDay(now)] ?? 0)
  const goal = project.goals?.dailyWords
  const phase = lunarPhase(now)
  const moon = `Tonight's moon: ${phaseName(phase).toLowerCase()}`
  if (goal && goal > 0) {
    return { phase, fill: Math.min(1, written / goal), caption: `${moon} · today ${written.toLocaleString()} of ${goal.toLocaleString()} words` }
  }
  return { phase, fill: Math.min(1, written / FILL_WITHOUT_GOAL), caption: `${moon} · ${written.toLocaleString()} words today` }
}

// Fill and caption only: the sky clock (ui/sky) owns the phase.
const update = () => {
  const { fill, caption } = skyFor(useProjectStore.getState().project, new Date())
  useSkyStore.getState().setSky({ fill, caption })
}

update()
const unsubscribe = useProjectStore.subscribe((s, prev) => {
  if (s.project.writingLog !== prev.project.writingLog || s.project.goals !== prev.project.goals || s.project.id !== prev.project.id) update()
})
// The real moon moves, and "today" rolls over at midnight.
const timer = setInterval(update, 10 * 60 * 1000)

import.meta.hot?.dispose(() => {
  unsubscribe()
  clearInterval(timer)
})
