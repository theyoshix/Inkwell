/**
 * Story structures shown beside the outline: three acts, a beat sheet and the
 * hero's journey. Each is a list of beats with where they usually fall; the
 * writer places chapters on them. The pure parts: the structures, placing
 * chapters, and where each placed chapter actually lands in the book.
 */
import type { Id, Project, StructureId } from '@/domain/types'

/** One beat of a structure. */
export interface Beat {
  /** Unique across every structure. */
  id: string
  name: string
  /** What happens on it, in a line. */
  about: string
  /** Where it usually falls, as a share of the book (0 to 1). */
  at: number
}

/** A story structure. */
export interface Structure {
  id: StructureId
  name: string
  beats: readonly Beat[]
}

/** Every structure, in menu order. */
export const STRUCTURES: readonly Structure[] = [
  {
    id: 'threeAct',
    name: 'Three acts',
    beats: [
      { id: 'ta-setup', name: 'Setup', about: "Who, where, and what's normal before it breaks.", at: 0 },
      { id: 'ta-inciting', name: 'Inciting incident', about: 'The event that sets the story moving.', at: 0.12 },
      { id: 'ta-turn1', name: 'First turning point', about: "No going back: the story's real question is asked.", at: 0.25 },
      { id: 'ta-midpoint', name: 'Midpoint', about: 'A reveal or reversal that changes the stakes.', at: 0.5 },
      { id: 'ta-turn2', name: 'Second turning point', about: 'The worst moment, or the last piece falls into place.', at: 0.75 },
      { id: 'ta-climax', name: 'Climax', about: 'The central conflict comes to a head.', at: 0.88 },
      { id: 'ta-resolution', name: 'Resolution', about: "What's changed, and the new normal.", at: 0.97 },
    ],
  },
  {
    id: 'beatSheet',
    name: 'Beat sheet',
    beats: [
      { id: 'bs-opening', name: 'Opening image', about: 'A snapshot of the world and the hero before.', at: 0 },
      { id: 'bs-setup', name: 'Setup', about: "The hero's life, wants and flaws; what needs fixing.", at: 0.05 },
      { id: 'bs-catalyst', name: 'Catalyst', about: "Something upends the hero's life.", at: 0.1 },
      { id: 'bs-debate', name: 'Debate', about: 'Doubt: should they go? Can they?', at: 0.15 },
      { id: 'bs-break', name: 'Into the new world', about: 'The hero chooses, and steps into something new.', at: 0.22 },
      { id: 'bs-promise', name: 'Promise of the premise', about: 'The story delivers what its idea promised.', at: 0.35 },
      { id: 'bs-midpoint', name: 'Midpoint', about: 'A false victory or a false defeat; the stakes rise.', at: 0.5 },
      { id: 'bs-pressure', name: 'Pressure mounts', about: 'Enemies regroup; doubts and cracks grow.', at: 0.62 },
      { id: 'bs-lowest', name: 'All is lost', about: 'The lowest point; something or someone is lost.', at: 0.75 },
      { id: 'bs-dark', name: 'Dark night', about: 'The hero takes stock, and finds what they were missing.', at: 0.8 },
      { id: 'bs-finale-in', name: 'Into the finale', about: "A new plan, from what they've learned.", at: 0.84 },
      { id: 'bs-finale', name: 'Finale', about: 'The plan is tested, and the hero has changed.', at: 0.9 },
      { id: 'bs-closing', name: 'Closing image', about: 'The opening image, answered.', at: 0.99 },
    ],
  },
  {
    id: 'journey',
    name: "Hero's journey",
    beats: [
      { id: 'hj-ordinary', name: 'The ordinary world', about: 'The hero at home, and what they lack.', at: 0 },
      { id: 'hj-call', name: 'Call to adventure', about: 'A problem or a chance arrives.', at: 0.1 },
      { id: 'hj-refusal', name: 'Refusal of the call', about: 'Fear, duty or doubt holds them back.', at: 0.15 },
      { id: 'hj-mentor', name: 'Meeting the mentor', about: 'Advice, a gift, or a push.', at: 0.2 },
      { id: 'hj-threshold', name: 'Crossing the threshold', about: 'They commit, and leave the known world.', at: 0.25 },
      { id: 'hj-tests', name: 'Tests, allies, enemies', about: 'Learning the rules of the new world.', at: 0.35 },
      { id: 'hj-approach', name: 'The approach', about: 'Preparing for the central ordeal.', at: 0.45 },
      { id: 'hj-ordeal', name: 'The ordeal', about: 'A brush with death, or the deepest fear faced.', at: 0.55 },
      { id: 'hj-reward', name: 'Reward', about: 'What they came for, won.', at: 0.65 },
      { id: 'hj-road', name: 'The road back', about: 'Consequences give chase.', at: 0.75 },
      { id: 'hj-resurrection', name: 'Resurrection', about: 'A final test; the hero is remade.', at: 0.88 },
      { id: 'hj-return', name: 'Return with the elixir', about: 'Home, changed, with something to share.', at: 0.97 },
    ],
  },
]

/** A structure by id. */
export function structureById(id: StructureId | undefined): Structure | undefined {
  return STRUCTURES.find((s) => s.id === id)
}

/** The structure shown beside the outline, if one is turned on. */
export function activeStructure(project: Pick<Project, 'structure'>): Structure | undefined {
  return structureById(project.structure?.template)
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
export function beatsOn(project: Pick<Project, 'structure'>, chapterId: Id): Beat[] {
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
  beat: Beat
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

/** "25%", for a share of the book. */
export const percent = (share: number) => `${Math.round(share * 100)}%`
