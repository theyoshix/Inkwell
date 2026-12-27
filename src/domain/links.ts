/**
 * Several links between the same two cards. Links have no direction, so A to
 * B and B to A are the same pair. Of a pair's links, the first in
 * `Project.relationships` is the top one: it's the one drawn when the canvas
 * shows one line per pair.
 */
import type { Id, Project, Relationship } from './types'

/** Whether two links join the same two cards, either way round. */
export function samePair(a: Pick<Relationship, 'from' | 'to'>, b: Pick<Relationship, 'from' | 'to'>): boolean {
  return (a.from === b.from && a.to === b.to) || (a.from === b.to && a.to === b.from)
}

/** Every link between two cards, the top one first. */
export function linksBetween(project: Pick<Project, 'relationships'>, from: Id, to: Id): Relationship[] {
  return project.relationships.filter((r) => samePair(r, { from, to }))
}

const words = (label: string) => label.trim().replace(/\s+/g, ' ').toLowerCase()

/** The link between two cards that already says this (ignoring case), if there is one. A link with no words says nothing, so a second one is a twin too. */
export function twinLink(project: Pick<Project, 'relationships'>, from: Id, to: Id, label: string): Relationship | undefined {
  return linksBetween(project, from, to).find((r) => words(r.label) === words(label))
}

/** The project with a link moved to a place among its pair's (0 makes it the top one). Links of other pairs stay where they are. */
export function moveLink(project: Project, id: Id, to: number): Project {
  const rel = project.relationships.find((r) => r.id === id)
  if (!rel) return project
  const pair = linksBetween(project, rel.from, rel.to)
  const others = pair.filter((r) => r !== rel)
  const at = Math.min(others.length, Math.max(0, to))
  if (pair[at] === rel) return project
  const order = [...others.slice(0, at), rel, ...others.slice(at)]
  return { ...project, relationships: project.relationships.map((r) => (samePair(r, rel) ? order.shift()! : r)) }
}

/** The writer's note on two linked cards, empty without one. It belongs to the pair: which of their links keeps it doesn't matter. */
export function pairNote(project: Pick<Project, 'relationships'>, from: Id, to: Id): string {
  return linksBetween(project, from, to).find((r) => r.note)?.note ?? ''
}

/** The project with the note on two linked cards changed (blank takes it off). Cards without a link can't have one. */
export function setPairNote(project: Project, from: Id, to: Id, text: string): Project {
  const pair = linksBetween(project, from, to)
  const keeper = pair.find((r) => r.note) ?? pair[0]
  if (!keeper || (keeper.note ?? '') === text) return project
  return {
    ...project,
    relationships: project.relationships.map((r) => {
      if (r !== keeper) return r
      const { note: _was, ...rest } = r
      return text.trim() ? { ...rest, note: text } : rest
    }),
  }
}

/** The project without a link. The pair's note goes on to another of their links; with the last one, it goes too. */
export function removeLink(project: Project, id: Id): Project {
  const rel = project.relationships.find((r) => r.id === id)
  if (!rel) return project
  const without = { ...project, relationships: project.relationships.filter((r) => r !== rel) }
  return rel.note ? setPairNote(without, rel.from, rel.to, rel.note) : without
}
