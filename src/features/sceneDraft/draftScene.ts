/**
 * "Draft this scene": the companion writes a first draft from the scene's
 * summary, point of view and cast. It comes as a draft card in the chat, and
 * goes into the scene only when the writer puts it there.
 */
import type { Project } from '@/domain/types'
import { useAiStore } from '@/features/ai/aiStore'
import { workInChat } from '@/features/ai/chatWork'
import { buildContext, linkedNotes } from '@/features/ai/context/buildContext'
import { notesBudget, replyReserve } from '@/features/ai/context/window'
import { chapterDate, codexWithAges } from '@/features/calendar/calendar'
import { linksTold } from '@/features/codex/linkTime'
import { useProjectStore } from '@/features/project/projectStore'
import { chapterScenes } from '@/features/scenes/scenes'
import { docToText } from '@/lib/text/words'
import { usePrefsStore } from '@/ui/prefs/prefsStore'
import { cleanDraft, ending, sceneBrief, sceneMessages, type SceneBrief, type SceneRequest } from './sceneBrief'

/** The prose a scene follows on from: its own, else a draft or the text of the one before it. */
function textBefore(project: Project, brief: SceneBrief): string {
  if (brief.text) return brief.text
  const at = project.chapterOrder.indexOf(brief.chapterId)
  const scenes = chapterScenes(project.chapters[brief.chapterId])
  const before = scenes[brief.number - 2]
  if (before) {
    // Drafted a moment ago and not put in yet: the next scene still follows it.
    const draft = useAiStore.getState().turns.findLast((t) => t.draftOf?.chapterId === brief.chapterId && t.draftOf.sceneKey === before.key && !t.error && t.content)
    if (!before.words && draft) return draft.content
  }
  // The nearest writing before it, for the voice as much as for the story.
  const earlier = scenes.slice(0, brief.number - 1).findLast((s) => s.words)
  if (earlier) return earlier.text
  for (let i = at - 1; i >= 0; i--) {
    const text = docToText(project.chapters[project.chapterOrder[i]]?.content).trim()
    if (text) return text
  }
  return ''
}

/**
 * Draft a scene in the chat; several take turns, each following on from the last.
 * @returns null once it's under way, or why it can't be.
 */
export function draftScene(request: SceneRequest): string | null {
  const first = sceneBrief(useProjectStore.getState().project, request)
  if ('problem' in first) return first.problem
  const started = workInChat({
    chapterId: request.chapterId,
    start: { prose: true, draftOf: { chapterId: first.chapterId, sceneKey: first.sceneKey, label: first.label } },
    async run({ update, ask }) {
      const { project } = useProjectStore.getState()
      const brief = sceneBrief(project, request)
      if ('problem' in brief) return update({ content: brief.problem, prose: false, draftOf: undefined })
      const chapter = project.chapters[brief.chapterId]
      const window = useAiStore.getState().contextWindow.tokens
      const ctx = buildContext({
        codex: codexWithAges(project, brief.chapterId),
        when: chapterDate(project, brief.chapterId),
        links: linksTold(project, brief.chapterId),
        kinds: project.kinds,
        languages: project.languages,
        // The plan is the scene's own; the chapter's synopsis covers more than it.
        chapter: { title: chapter.title, synopsis: brief.plan === chapter.synopsis.trim() ? '' : chapter.synopsis, mood: chapter.mood },
        chapterText: docToText(chapter.content),
        // Who the plan names matters most.
        selection: [brief.plan, ...brief.cast.map((e) => e.name)].join('\n'),
        notes: usePrefsStore.getState().companionNotes ? linkedNotes(project, brief.chapterId) : undefined,
        tokenBudget: notesBudget(window),
      })
      update({ contextUsed: ctx.included.map((e) => e.name) })
      const before = ending(textBefore(project, brief), Math.min(8000, Math.max(1500, Math.round(window / 2))))
      const text = await ask(sceneMessages(brief, { context: ctx.text, before, style: project.houseStyle }), {
        temperature: 0.8,
        maxTokens: Math.max(1024, replyReserve(window)),
        clean: cleanDraft,
        onText: (content) => update({ content }),
      })
      update({ content: text })
    },
  })
  return started ? null : 'I’m still answering. Ask again when that’s done.'
}
