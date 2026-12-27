/**
 * Links that change over the story: rivals until chapter 12, then allies. A
 * link's own words, kind and color are how it starts; each step says how it
 * stands from a chapter on, until a later one. As with an entry's changing
 * details (features/codex/facts.ts), a step on a chapter no longer in the
 * story is ignored rather than lost, and in a series the story runs on
 * through the books.
 */
import { bookStart, storyOrder } from './series'
import { newId, type Id, type LinkStep, type Project, type Relationship } from './types'

/** What steps need of a project: its chapter order, and its series' if it's in one. */
export type StoryLine = Pick<Project, 'chapterOrder'> & Partial<Pick<Project, 'id' | 'series'>>

/** One link, or one step of it: what an edit changes. */
export interface LinkPart {
  link: Id
  step?: Id
}

/** How a link stands for a stretch of the story. */
export interface LinkStage {
  /** The step it comes from; none for how it starts. */
  step?: LinkStep
  /** The link with this stage's words, kind and color. */
  rel: Relationship
}

const withId = (story: StoryLine) => ({ id: story.id ?? '', chapterOrder: story.chapterOrder, series: story.series })

/** A link's steps that count, in story order. */
export function stepsOf(rel: Relationship, story: StoryLine): LinkStep[] {
  if (!rel.steps?.length) return []
  const order = new Map(storyOrder(withId(story)).map((id, i) => [id, i]))
  return rel.steps.filter((s) => order.has(s.chapterId)).sort((a, b) => order.get(a.chapterId)! - order.get(b.chapterId)!)
}

/** The step a link stands at in a chapter (null: the start of the book), or undefined while it's as it started. */
export function stepAt(rel: Relationship, story: StoryLine, chapterId: Id | null): LinkStep | undefined {
  const steps = stepsOf(rel, story)
  if (!steps.length) return undefined
  const order = storyOrder(withId(story))
  const at = chapterId ? order.indexOf(chapterId) : bookStart(withId(story)) - 1
  return steps.filter((s) => order.indexOf(s.chapterId) <= at).at(-1)
}

/** The link with a step's words, kind and color in place of its own. */
function dressed(rel: Relationship, step: LinkStep): Relationship {
  const { kind: _kind, color: _color, ...rest } = rel
  return { ...rest, label: step.label, ...(step.kind && { kind: step.kind }), ...(step.color && { color: step.color }) }
}

/** A link as it stands at a chapter (null: the start of the book). The very same one when nothing has changed it yet. */
export function linkAt(rel: Relationship, story: StoryLine, chapterId: Id | null): Relationship {
  const step = stepAt(rel, story, chapterId)
  return step ? dressed(rel, step) : rel
}

/** Every link as it stands at a chapter (null: the start of the book). */
export function linksAt(project: StoryLine & Pick<Project, 'relationships'>, chapterId: Id | null): Relationship[] {
  return project.relationships.some((r) => r.steps?.length) ? project.relationships.map((r) => linkAt(r, project, chapterId)) : project.relationships
}

/** Every way a link stands, in story order: how it starts, then each step. */
export function stagesOf(rel: Relationship, story: StoryLine): LinkStage[] {
  return [{ rel }, ...stepsOf(rel, story).map((step) => ({ step, rel: dressed(rel, step) }))]
}

/** How a link stood just before a chapter's stage, and what it turns into after it. */
export function stagesAround(rel: Relationship, story: StoryLine, chapterId: Id | null): { before?: LinkStage; next?: LinkStage } {
  const stages = stagesOf(rel, story)
  const step = stepAt(rel, story, chapterId)
  const at = stages.findIndex((s) => s.step?.id === step?.id)
  return { before: stages[at - 1], next: stages[at + 1] }
}

/** The project with one link changed. */
const change = (project: Project, id: Id, fn: (rel: Relationship) => Relationship): Project => ({ ...project, relationships: project.relationships.map((r) => (r.id === id ? fn(r) : r)) })

/** An object without the properties that are undefined, so files don't fill up with them. */
const clean = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T

/** The project with a link's words, kind or color changed: how it starts, or at one of its steps. Undefined takes a kind or color off. */
export function patchLink(project: Project, { link, step }: LinkPart, patch: Partial<Pick<Relationship, 'label' | 'kind' | 'color'>>): Project {
  const said = patch.label === undefined ? patch : { ...patch, label: patch.label.trim() }
  return change(project, link, (r) => (step ? { ...r, steps: r.steps?.map((s) => (s.id === step ? clean({ ...s, ...said }) : s)) } : clean({ ...r, ...said })))
}

/** The project with a link standing differently from a chapter on. A step already there is replaced. */
export function addStep(project: Project, link: Id, step: Omit<LinkStep, 'id'>): Project {
  return change(project, link, (r) => ({ ...r, steps: [...(r.steps ?? []).filter((s) => s.chapterId !== step.chapterId), clean({ ...step, id: newId('step'), label: step.label.trim() })] }))
}

/** The project without one step of a link: it stands as it did before it. */
export function removeStep(project: Project, { link, step }: LinkPart): Project {
  return change(project, link, ({ steps, ...r }) => {
    const left = (steps ?? []).filter((s) => s.id !== step)
    return left.length ? { ...r, steps: left } : r
  })
}
