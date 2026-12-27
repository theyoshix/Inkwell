/** Links over the story, in words: when a stage starts, what's told to the companion, what a character knows. Pure. */
import { stagesAround, linkAt, type LinkStage, type StoryLine } from '@/domain/linkSteps'
import { chapterLabel } from '@/domain/series'
import type { Id, Project, Relationship } from '@/domain/types'
import { linkWords } from './ties'

/** When a stage of a link starts: "from the start", "from ch. 12", or with its book's name in another book of the series. */
export function sinceWords(project: Pick<Project, 'id' | 'chapterOrder' | 'chapters' | 'series'>, stage: LinkStage): string {
  if (!stage.step) return 'from the start'
  const at = project.chapterOrder.indexOf(stage.step.chapterId)
  return `from ${at === -1 ? (chapterLabel(project, stage.step.chapterId) ?? 'a later chapter') : `ch. ${at + 1}`}`
}

/** What a stage says, never empty: "plain link" when it has no words or kind. */
export function stageWords(project: Project, stage: LinkStage): string {
  return linkWords(project, stage.rel) || 'plain link'
}

/** What a link says at a chapter, with what it was just before, never what comes later: "allies (before that: rivals)". */
export function wordsSoFar(project: Project, rel: Relationship, chapterId: Id | null): string {
  const now = linkWords(project, linkAt(rel, project as StoryLine, chapterId))
  const before = stagesAround(rel, project, chapterId).before
  const was = before && linkWords(project, before.rel)
  return was && was !== now ? `${now || 'no longer'} (before that: ${was})` : now
}

/** A link between two entries, for the companion: what it says at this point, and the writer's note on the two. */
export interface ToldLink {
  from: Id
  to: Id
  says?: string
  note?: string
}

/** Every link as the companion is told it while a chapter is being written. */
export function linksTold(project: Project, chapterId: Id | null): ToldLink[] {
  return project.relationships.map((r) => ({ from: r.from, to: r.to, says: wordsSoFar(project, r, chapterId), note: r.note }))
}
