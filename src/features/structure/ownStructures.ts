/**
 * The writer's own story structures: made from nothing or from a copy of
 * another, and kept with the book (`Project.structure.own`). A copy can also
 * be kept on this computer for other books (structureStore.ts). Beats stay in
 * the order they fall in the book, so moving one means changing its place.
 * Pure.
 */
import { newId, type OwnStructure, type OwnStructureId, type Project, type StoryBeat, type StructureId } from '@/domain/types'
import { setStructure, type Structure } from './structures'

/** Whether a structure is one of the writer's own. */
export function isOwnStructure(id: StructureId): id is OwnStructureId {
  return id.startsWith('own:')
}

const ownId = (): OwnStructureId => `own:${newId('st')}`
const inOrder = (beats: readonly StoryBeat[]) => [...beats].sort((a, b) => a.at - b.at)

/** A new structure with no beats yet. */
export const newStructure = (name: string): OwnStructure => ({ id: ownId(), name: name.trim(), beats: [] })

const own = (project: Project) => project.structure?.own ?? []
const withOwn = (project: Project, list: OwnStructure[]): Project => {
  const { own: _was, ...rest } = project.structure ?? {}
  return { ...project, structure: list.length ? { ...rest, own: list } : rest }
}

/** Add a structure to the book (or put this version in place of the one with its id) and show it beside the outline. */
export function addStructure(project: Project, structure: OwnStructure): Project {
  const there = own(project).some((s) => s.id === structure.id)
  const list = there ? own(project).map((s) => (s.id === structure.id ? structure : s)) : [...own(project), structure]
  return setStructure(withOwn(project, list), structure.id)
}

/**
 * Add a copy of a structure to the book, to change freely, and show it.
 * Chapters placed on the original's beats are placed on the copy's too; the
 * original keeps its own.
 */
export function copyStructure(project: Project, from: Structure): { project: Project; id: OwnStructureId } {
  const placed = project.structure?.beats ?? {}
  const beats = from.beats.map((b) => ({ ...b, id: newId('bt') }))
  const copy: OwnStructure = { id: ownId(), name: `${from.name} (my version)`, beats }
  const carried = Object.fromEntries(from.beats.flatMap((b, i) => (placed[b.id] ? [[beats[i].id, placed[b.id]]] : [])))
  const next = addStructure(project, copy)
  return { id: copy.id, project: { ...next, structure: { ...next.structure, beats: { ...placed, ...carried } } } }
}

/** The project without these beats' chapters. */
function unplaced(project: Project, beatIds: string[]): Project {
  const placed = project.structure?.beats
  if (!placed || !beatIds.some((id) => id in placed)) return project
  return { ...project, structure: { ...project.structure, beats: Object.fromEntries(Object.entries(placed).filter(([id]) => !beatIds.includes(id))) } }
}

/** Remove one of the writer's own structures, and what was placed on it. */
export function removeStructure(project: Project, id: OwnStructureId): Project {
  const gone = own(project).find((s) => s.id === id)
  if (!gone) return project
  const next = unplaced(withOwn(project, own(project).filter((s) => s.id !== id)), gone.beats.map((b) => b.id))
  return next.structure?.template === id ? setStructure(next, undefined) : next
}

const change = (project: Project, id: OwnStructureId, fn: (s: OwnStructure) => OwnStructure): Project =>
  own(project).some((s) => s.id === id) ? withOwn(project, own(project).map((s) => (s.id === id ? fn(s) : s))) : project

/** Rename one of the writer's own structures. */
export const renameStructure = (project: Project, id: OwnStructureId, name: string) => change(project, id, (s) => ({ ...s, name }))

/** Where a new beat goes: a tenth of the book after the last, or in the widest gap once the end is reached. */
export function nextBeatAt(beats: readonly StoryBeat[]): number {
  if (!beats.length) return 0
  const at = inOrder(beats).map((b) => b.at)
  const after = Math.round((at[at.length - 1] + 0.1) * 100) / 100
  if (after <= 1) return after
  let best = { gap: at[0], mid: at[0] / 2 }
  for (let i = 1; i < at.length; i++) if (at[i] - at[i - 1] > best.gap) best = { gap: at[i] - at[i - 1], mid: (at[i] + at[i - 1]) / 2 }
  return Math.round(best.mid * 100) / 100
}

/** Add an empty beat to a structure. */
export const addBeat = (project: Project, id: OwnStructureId) =>
  change(project, id, (s) => ({ ...s, beats: inOrder([...s.beats, { id: newId('bt'), name: '', about: '', at: nextBeatAt(s.beats) }]) }))

/** Change a beat; one given a new place moves to it. */
export const editBeat = (project: Project, id: OwnStructureId, beatId: string, patch: Partial<Omit<StoryBeat, 'id'>>) =>
  change(project, id, (s) => ({ ...s, beats: inOrder(s.beats.map((b) => (b.id === beatId ? { ...b, ...patch } : b))) }))

/** Remove a beat, and its chapter from it. */
export const removeBeat = (project: Project, id: OwnStructureId, beatId: string) =>
  unplaced(change(project, id, (s) => ({ ...s, beats: s.beats.filter((b) => b.id !== beatId) })), [beatId])

/** A share of the book from what was typed ("25", "25%", "12,5"), kept between 0 and 1; null if it isn't a number. */
export function parseShare(text: string): number | null {
  const typed = text.replace('%', '').replace(',', '.').trim()
  const n = Number(typed)
  return typed && Number.isFinite(n) ? Math.min(1, Math.max(0, n / 100)) : null
}

/** Structures read back from this computer; anything that isn't one is left out. */
export function readStructures(data: unknown): OwnStructure[] {
  if (!Array.isArray(data)) return []
  const seen = new Set<string>()
  return data.flatMap((s: Partial<OwnStructure> | null) => {
    if (!s || typeof s.id !== 'string' || !isOwnStructure(s.id) || seen.has(s.id) || typeof s.name !== 'string' || !Array.isArray(s.beats)) return []
    seen.add(s.id)
    const beats = s.beats.filter((b) => b && typeof b.id === 'string' && typeof b.name === 'string' && typeof b.about === 'string' && b.at >= 0 && b.at <= 1)
    return [{ id: s.id, name: s.name, beats: inOrder(beats.map(({ id, name, about, at }) => ({ id, name, about, at }))) }]
  })
}

/** Whether two versions of a structure say the same thing. */
export const sameStructure = (a: OwnStructure, b: OwnStructure) => JSON.stringify([a.name, a.beats.map((x) => [x.id, x.name, x.about, x.at])]) === JSON.stringify([b.name, b.beats.map((x) => [x.id, x.name, x.about, x.at])])
