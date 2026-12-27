/**
 * A first draft of a scene, the pure parts: what there is to draft it from
 * (its summary, point of view, cast and the scenes either side), what the
 * companion is asked, and where the draft goes.
 */
import type { CodexEntry, HouseStyle, Id, Project } from '@/domain/types'
import type { ChatMessage } from '@/features/ai/providers'
import { sceneEyes } from '@/features/pov/pov'
import { chapterScenes, sceneCast } from '@/features/scenes/scenes'
import { styleRules } from '@/features/style/houseStyle'
import { countWords } from '@/lib/text/words'

/** Which scene to draft, and anything the writer said about it. */
export interface SceneRequest {
  chapterId: Id
  /** Its number in the chapter; may be left out when there's only one. */
  scene?: number
  /** What happens, or more about it, in the writer's words. */
  brief?: string
  /** How long, if they said. */
  words?: number
}

/** What a scene is drafted from. */
export interface SceneBrief {
  chapterId: Id
  sceneKey: string
  number: number
  /** "scene 2 of “Ashfall”", or "“Ashfall”" for a chapter that's one scene. */
  label: string
  /** What happens in it. */
  plan: string
  /** Whose eyes it's seen through. */
  pov?: CodexEntry
  /** Who and what the plan names, and whoever it's seen through. */
  cast: CodexEntry[]
  /** Words there already: the draft carries on from them. */
  written: number
  /** Its text so far. */
  text: string
  /** The scenes either side, in a line, so the draft joins them up. */
  before?: string
  after?: string
  /** About how many words to write. */
  words: number
}

/** Fewest and most words asked for when the writer doesn't say. */
const WORDS = { least: 300, most: 1200, usual: 600 }

/** Gather what a scene is drafted from, or say why it can't be. */
export function sceneBrief(project: Project, { chapterId, scene: number, brief, words }: SceneRequest): SceneBrief | { problem: string } {
  const chapter = project.chapters[chapterId]
  if (!chapter) return { problem: 'That chapter isn’t in the book any more.' }
  const scenes = chapterScenes(chapter)
  const one = scenes.length === 1
  const index = one && number === undefined ? 0 : (number ?? 0) - 1
  if (number === undefined && !one) return { problem: `This chapter has ${scenes.length} scenes. Say which: “Draft scene 2”.` }
  const scene = scenes[index]
  if (!scene) return { problem: one ? 'This chapter is one scene so far.' : `This chapter has ${scenes.length} scenes.` }

  // A chapter that's one scene is planned by its synopsis as often as by a scene summary.
  const summary = scene.summary.trim() || (one ? chapter.synopsis.trim() : '')
  const plan = [summary, brief?.trim()].filter(Boolean).join('\n')
  if (!plan) return { problem: `It has no summary to go by. Write one in the outline, or say what happens: “Draft scene ${scene.number}: …”.` }

  const pov = sceneEyes(chapter, project.codex, scene.key)
  const cast = sceneCast({ text: `${plan}\n${scene.text}` }, project.codex, pov?.id).map((id) => project.codex[id])
  const share = chapter.target ? Math.round(Math.max(0, chapter.target / scenes.length - scene.words) / 50) * 50 : WORDS.usual
  const at = project.chapterOrder.indexOf(chapterId)
  const beside = (step: -1 | 1) => {
    const near = scenes[index + step]
    if (near) return near.summary.trim() || undefined
    return project.chapters[project.chapterOrder[at + step]]?.synopsis.trim() || undefined
  }
  return {
    chapterId,
    sceneKey: scene.key,
    number: scene.number,
    label: one ? `“${chapter.title || 'Untitled'}”` : `scene ${scene.number} of “${chapter.title || 'Untitled'}”`,
    plan,
    pov,
    cast,
    written: scene.words,
    text: scene.text.trim(),
    before: beside(-1),
    after: beside(1),
    words: words ? Math.min(5000, Math.max(50, words)) : Math.min(WORDS.most, Math.max(WORDS.least, share)),
  }
}

/** The end of a text, from the start of a paragraph when there's one near. */
export function ending(text: string, max: number): string {
  const whole = text.trimEnd()
  if (whole.length <= max) return whole
  const cut = whole.slice(-max)
  return cut.slice(cut.indexOf('\n') + 1) || cut
}

/** What the companion is asked for a draft. */
export function sceneMessages(brief: SceneBrief, given: { context: string; before: string; style?: HouseStyle }): ChatMessage[] {
  const goesOn = !!brief.text
  const system = [
    "You draft scenes for a novelist, from their plan, for them to rework. Write as they do: the same tense, person, spelling and way of telling as the text you're given.",
    'Keep to the plan. Add what a scene needs to live (action, talk, the place), but no new named people, places or turns of the plot, and nothing that contradicts the notes.',
    ...(brief.pov ? [`The scene is seen through ${brief.pov.name.trim() || 'one person'}: only what they see, know and feel.`] : []),
    ...styleRules(given.style),
    'Write in the language of the plan. Reply with only the prose, in paragraphs: no title, no scene breaks, no notes.',
    '',
    given.context,
  ].join('\n')
  const user = [
    brief.before ? `What happens just before this scene: ${brief.before}` : '',
    brief.after ? `What happens after it (don't write this; leave room for it): ${brief.after}` : '',
    given.before ? `${goesOn ? 'The scene so far' : 'The text just before the scene'}:\n"""${given.before}"""` : '',
    `The plan for the scene: ${brief.plan}`,
    `${goesOn ? 'Carry on from where the text stops, without repeating it, to the end of the plan' : 'Write the scene'}, in about ${brief.words} words.`,
  ]
  return [
    { role: 'system', content: system },
    { role: 'user', content: user.filter(Boolean).join('\n\n') },
  ]
}

/** A reply as prose alone: without its thinking, a fence, a title or scene breaks. */
export function cleanDraft(reply: string): string {
  return reply
    .replace(/<think>[\s\S]*?(<\/think>|$)/gi, '')
    .replace(/^\s*```\w*\n?|```\s*$/g, '')
    .replace(/\r/g, '')
    .replace(/^\s*(?:#{1,6} .*|\*\*[^*\n]+\*\*|scene \d+[^\n]{0,60})\n+/i, '')
    .replace(/^[ \t]*(?:(?:\*[ \t]*){3,}|-{3,}|#)[ \t]*$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/** How a draft compares with what was asked, for its caption. */
export const draftLength = (text: string) => `${countWords(text).toLocaleString()} words`

/** Which scenes "draft this chapter" means: every planned one not written yet, else the chapter's one scene (or none in particular). */
export function scenesToDraft(project: Project, chapterId: Id): (number | undefined)[] {
  const chapter = project.chapters[chapterId]
  const scenes = chapter ? chapterScenes(chapter) : []
  const planned = scenes.filter((s) => !s.words && s.summary.trim()).map((s) => s.number)
  return scenes.length > 1 && planned.length ? planned : [undefined]
}
