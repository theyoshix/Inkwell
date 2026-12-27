/**
 * Running a rehearsal in the chat. While one is on, messages go to the
 * character (or direct the two in a scene), not to the companion, and what's
 * said stays out of the companion's own conversation. Nothing in the book
 * changes: afterwards the companion can go over it and propose changes, on
 * the usual cards.
 */
import type { Id, Project } from '@/domain/types'
import { useAiStore, type ConversationTurn } from '@/features/ai/aiStore'
import { workInChat } from '@/features/ai/chatWork'
import { fitConversation, replyReserve } from '@/features/ai/context/window'
import { companionPrompt } from '@/features/lunaris/companion'
import { useCompanionStore } from '@/features/lunaris/companionStore'
import { useProjectStore } from '@/features/project/projectStore'
import { characterMessages, cleanSaid, readReview, reviewMessages, speakingOrder, type Rehearsal, type Said } from './rehearsal'

/** What to say to have the companion look back over a rehearsal. */
export const GO_OVER = 'Go over the rehearsal'

/** The rehearsal that's on, if everyone in it is still in the book and its talk still in the chat. */
function onNow(rehearsal: Rehearsal | undefined, turns: ConversationTurn[], codex: Project['codex']): Rehearsal | undefined {
  return rehearsal && [...rehearsal.cast, rehearsal.as].every((id) => !id || codex[id]) && turns.some((t) => t.rehearsal?.id === rehearsal.id) ? rehearsal : undefined
}

/** The rehearsal that's on, or undefined. */
export function activeRehearsal(): Rehearsal | undefined {
  const { rehearsal, turns } = useAiStore.getState()
  return onNow(rehearsal, turns, useProjectStore.getState().project.codex)
}

/** The rehearsal that's on, or undefined, for components. */
export function useRehearsal(): Rehearsal | undefined {
  const codex = useProjectStore((s) => s.project.codex)
  return useAiStore((s) => onNow(s.rehearsal, s.turns, codex))
}

/** "Mira", or "Mira and Captain Voss". */
export function castNames(project: Project, cast: Id[]): string {
  return cast.map((id) => project.codex[id]?.name.trim() || 'Someone').join(' and ')
}

/** What was said in a rehearsal, oldest first. */
function saidIn({ id }: Rehearsal): Said[] {
  return useAiStore
    .getState()
    .turns.filter((t) => t.rehearsal?.id === id && t.content.trim() && !t.error && (t.role === 'user' || t.speaker))
    .map((t) => ({ speaker: t.speaker?.id, text: t.content }))
}

/** Put a turn of Inkwell's or the writer's in the chat; the model that answers as the companion never sees it. */
function addTurn(turn: Pick<ConversationTurn, 'role' | 'content'> & Partial<ConversationTurn>) {
  useAiStore.setState((s) => ({ turns: [...s.turns, { id: crypto.randomUUID(), local: true, ...(turn.role === 'assistant' && { mood: 'happy', companionId: useCompanionStore.getState().activeId }), ...turn }] }))
}

/** Start a rehearsal, ending one that's on. With a scene set for two, they begin it. */
export function startRehearsal(rehearsal: Omit<Rehearsal, 'id'>, setup?: string) {
  if (activeRehearsal()) endRehearsal()
  const { project } = useProjectStore.getState()
  const started: Rehearsal = { ...rehearsal, id: crypto.randomUUID() }
  const names = castNames(project, started.cast)
  addTurn({
    role: 'assistant',
    rehearsal: started,
    content:
      started.cast.length > 1
        ? `The stage is theirs: ${names}. ${setup ? 'Say what happens next, or let them go on.' : 'Say what happens, or let them begin.'}`
        : `${names} is listening. What you write now goes to them${started.as ? `, from ${castNames(project, [started.as])}` : ''}.`,
  })
  useAiStore.setState({ rehearsal: started })
  if (setup) sayInRehearsal(setup)
}

const END = /^(?:(?:please )?(?:end|stop|finish|leave) (?:the |this )?rehearsal|(?:that's )?the end of the rehearsal)$/
const ON = /^(?:go on|keep going|carry on|continue|begin|start)$/

const spoken = (message: string) => message.toLowerCase().replace(/’/g, "'").replace(/[\s.!…]+$/, '').trim()

/** Say something in the rehearsal that's on: to the character, or as a direction to two (nothing: they go on by themselves). */
export function sayInRehearsal(message = '') {
  const rehearsal = activeRehearsal()
  if (!rehearsal) return
  const said = spoken(message)
  if (END.test(said)) return endRehearsal()
  if (said === GO_OVER.toLowerCase()) {
    endRehearsal()
    goOverRehearsal()
    return
  }
  if (useAiStore.getState().busy) return
  const pair = rehearsal.cast.length > 1
  const direction = pair && ON.test(said) ? '' : message.trim()
  if (direction) addTurn({ role: 'user', content: direction, rehearsal })
  else if (!pair) return
  for (const id of speakingOrder(useProjectStore.getState().project, rehearsal, saidIn(rehearsal), direction)) speak(rehearsal, id)
}

/** One character's next words. */
function speak(rehearsal: Rehearsal, id: Id) {
  const name = castNames(useProjectStore.getState().project, [id])
  workInChat({
    start: { speaker: { id, name }, rehearsal, local: true },
    async run({ update, ask }) {
      const { project } = useProjectStore.getState()
      const window = useAiStore.getState().contextWindow.tokens
      if (!project.codex[id]) return update({ content: `${name} isn’t in the book any more.`, speaker: undefined })
      const [system, ...talk] = characterMessages(project, rehearsal, id, saidIn(rehearsal), window)
      const others = rehearsal.cast.filter((c) => c !== id).flatMap((c) => (project.codex[c] ? [project.codex[c].name, ...project.codex[c].aliases] : []))
      const text = await ask([system, ...fitConversation(system.content, talk, window).messages], {
        temperature: 0.9,
        maxTokens: Math.max(1024, Math.round(replyReserve(window) / 2)),
        clean: (reply) => cleanSaid(reply, name, others),
        onText: (content) => update({ content }),
      })
      update({ content: text })
    },
  })
}

/** End the rehearsal; the companion offers to go over it if there was one to speak of. */
export function endRehearsal() {
  const { rehearsal, abort, turns } = useAiStore.getState()
  if (!rehearsal) return
  // Whoever is still speaking stops; an answer of the companion's own doesn't.
  if (turns.at(-1)?.speaker) abort?.abort()
  const spoke = saidIn(rehearsal).some((s) => s.speaker)
  useAiStore.setState({ rehearsal: undefined })
  addTurn({
    role: 'assistant',
    content: spoke ? 'And we’re out of the rehearsal. Nothing they said has changed your book. Shall I go over it for anything worth keeping?' : 'And we’re out of the rehearsal.',
    suggestions: spoke ? [GO_OVER] : undefined,
  })
}

/**
 * The companion looks back over the latest rehearsal and proposes changes to
 * the cards and lines of those in it, each to accept or not.
 * @returns false when there's none to go over.
 */
export function goOverRehearsal(): boolean {
  const { codex } = useProjectStore.getState().project
  const rehearsal = useAiStore.getState().turns.findLast((t) => t.rehearsal && t.speaker)?.rehearsal
  if (!rehearsal || rehearsal.cast.some((id) => !codex[id])) return false
  return workInChat({
    chapterId: rehearsal.chapterId,
    async run({ update, ask }) {
      const { project } = useProjectStore.getState()
      const window = useAiStore.getState().contextWindow.tokens
      const reply = await ask(reviewMessages(project, rehearsal, saidIn(rehearsal), companionPrompt(useCompanionStore.getState().active()), window), {
        temperature: 0.5,
        maxTokens: Math.max(1024, replyReserve(window)),
        clean: (r) => r.replace(/<think>[\s\S]*?(<\/think>|$)/gi, '').trim(),
        onText: (content) => update({ content }),
      })
      const { text, actions, edits } = readReview(project, rehearsal, reply)
      update({
        content: text || (actions.length || edits.length ? 'Here’s what I’d keep.' : 'Nothing there I’d change.'),
        actions: actions.length ? actions.map((action) => ({ id: crypto.randomUUID(), action })) : undefined,
        edits: edits.length ? edits.map((e) => ({ ...e, id: crypto.randomUUID() })) : undefined,
      })
    },
  })
}
