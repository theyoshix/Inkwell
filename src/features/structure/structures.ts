/**
 * Story structures shown beside the outline: the ones Inkwell comes with
 * (builtins.ts) and the writer's own (ownStructures.ts). Each is a list of
 * beats with where they usually fall; the writer places chapters on them. The
 * pure parts: finding structures, placing chapters, and where each placed
 * chapter actually lands in the book.
 */
import type { Id, Project, StoryBeat, StructureId } from '@/domain/types'
import { STRUCTURES } from './builtins'

/** A story structure. */
export interface Structure {
  id: StructureId
  name: string
  /** What it's good for, in a line (the ones Inkwell comes with). */
  about?: string
  beats: readonly StoryBeat[]
}

/** Every structure a book can show: its own first, then the ones Inkwell comes with. */
export function structuresOf(project: Pick<Project, 'structure'>): readonly Structure[] {
  return [...(project.structure?.own ?? []), ...STRUCTURES]
}

/** The structure shown beside the outline, if one is turned on. */
export function activeStructure(project: Pick<Project, 'structure'>): Structure | undefined {
  const id = project.structure?.template
  return id ? structuresOf(project).find((s) => s.id === id) : undefined
}

/** Show a structure beside the outline, or none. Placements are kept either way. */
export function setStructure(project: Project, template: StructureId | undefined): Project {
  return { ...project, structure: { ...project.structure, template } }
}

/** Place a chapter on a beat, or take the beat's chapter off it (`undefined`). */
export function placeBeat(project: Project, beatId: string, chapterId: Id | undefined): Project {
  const { [beatId]: _old, ...rest } = project.structure?.beats ?? {}
  const beats = chapterId ? { ...rest, [beatId]: chapterId } : rest
  return { ...project, structure: { ...project.structure, beats } }
}

/** The beats of the shown structure that a chapter is placed on, in story order. */
export function beatsOn(project: Pick<Project, 'structure'>, chapterId: Id): StoryBeat[] {
  const placed = project.structure?.beats ?? {}
  return activeStructure(project)?.beats.filter((b) => placed[b.id] === chapterId) ?? []
}

/**
 * Where each chapter falls in the book, as a share of it (0 to 1): its middle,
 * by words. With no words written yet, by its place in the order instead.
 */
export function chapterPositions(project: Pick<Project, 'chapterOrder' | 'chapters'>): Record<Id, number> {
  const chapters = project.chapterOrder.flatMap((id) => (project.chapters[id] ? [project.chapters[id]] : []))
  const total = chapters.reduce((n, c) => n + Math.max(0, c.wordCount), 0)
  const out: Record<Id, number> = {}
  let before = 0
  chapters.forEach((c, i) => {
    const words = Math.max(0, c.wordCount)
    out[c.id] = total > 0 ? (before + words / 2) / total : (i + 0.5) / chapters.length
    before += words
  })
  return out
}

/** How far from its usual place a beat can land before it's called early or late. */
export const DRIFT = 0.15

/** A beat of the shown structure, with its chapter (if placed) and where that lands. */
export interface BeatPlacement {
  beat: StoryBeat
  chapterId?: Id
  /** Where the chapter falls in the book (0 to 1). */
  lands?: number
  /** Well before or after where the beat usually falls. */
  drift?: 'early' | 'late'
}

/** The shown structure's beats, each with its chapter and where it lands. Chapters since deleted count as unplaced. */
export function beatPlacements(project: Project): BeatPlacement[] {
  const structure = activeStructure(project)
  if (!structure) return []
  const at = chapterPositions(project)
  const placed = project.structure?.beats ?? {}
  return structure.beats.map((beat) => {
    const chapterId = placed[beat.id]
    const lands = chapterId === undefined ? undefined : at[chapterId]
    if (lands === undefined) return { beat }
    const off = lands - beat.at
    return { beat, chapterId, lands, drift: off > DRIFT ? 'late' : off < -DRIFT ? 'early' : undefined }
  })
}

/** A beat's name for a list. */
export const beatName = (beat: Pick<StoryBeat, 'name'>) => beat.name.trim() || 'Untitled beat'

/** "25%", for a share of the book. */
export const percent = (share: number) => `${Math.round(share * 100)}%`
