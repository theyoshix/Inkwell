/**
 * What the companion can call on while she answers, and what she's told came
 * of it. Besides the actions (chatActions.ts), she can read a chapter, look
 * something up in the codex, mark changes in a chapter's text and offer new
 * prose for it. What's asked for in the project is done straight away (one
 * Undo puts it back); the writer's own prose changes only when they accept it.
 */
import type { Id, Project } from '@/domain/types'
import { linksTold } from '@/features/codex/linkTime'
import { locateQuote } from '@/features/proofread/proofread'
import { docToText } from '@/lib/text/words'
import { ACTION_TOOLS, actionFromCall, findChapter, findEntry, planAction, REMEMBER_TOOL, type ChatAction } from './chatActions'
import { formatEntry } from './context/buildContext'
import { editsFrom, pairParagraphs, type ProposedEdit } from './edits'
import type { ToolCall, ToolSpec } from './providers'

const text = (description: string) => ({ type: 'string', description })
const CHAPTER = text('A chapter title, or "chapter 4"; the open chapter if left out')

/** Reading and writing: the tools that aren't things to do in the project. */
export const TEXT_TOOLS: ToolSpec[] = [
  {
    name: 'read_chapter',
    description: "Read a chapter's text. Use it before you answer about, or change, a chapter whose text you haven't been given.",
    parameters: { type: 'object', properties: { chapter: CHAPTER, part: { type: 'integer', description: 'Which part, when it comes in several' } }, required: [] },
  },
  {
    name: 'look_up',
    description: 'Look up a codex entry in full, with what it is linked to. With no name: every entry and chapter there is.',
    parameters: { type: 'object', properties: { name: text('The entry, by name or alias') }, required: [] },
  },
  {
    name: 'edit_text',
    description: "Mark changes to a chapter's existing text, for the writer to accept or not. For any request to fix, tighten, reword, revise or cut.",
    parameters: {
      type: 'object',
      properties: {
        edits: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              quote: text('The words to change, copied exactly, from within one paragraph'),
              replacement: text('The new words; empty to cut them'),
              note: text('Why, in a few words'),
            },
            required: ['quote', 'replacement'],
          },
        },
        chapter: CHAPTER,
      },
      required: ['edits'],
    },
  },
  {
    name: 'add_prose',
    description: 'Offer new prose for a chapter (never replacing what is there), for the writer to add or not. Only when they ask for prose in the book.',
    parameters: {
      type: 'object',
      properties: {
        text: text('The prose, with a blank line between paragraphs'),
        after: text('The last words of the paragraph it follows, copied exactly; left out, it goes at the end of the chapter'),
        chapter: CHAPTER,
      },
      required: ['text'],
    },
  },
]

/** Every tool to offer. */
export function chatTools(memory: boolean): ToolSpec[] {
  return [...TEXT_TOOLS, ...ACTION_TOOLS, ...(memory ? [REMEMBER_TOOL] : [])]
}

/** What the writer is looking at, for a call to work with. */
export interface CallScene {
  project: Project
  openChapter?: Id
  canProofread: boolean
  memory: boolean
  /** Most characters of a chapter to hand over at once. */
  room: number
}

/** What a call comes to: words for the model, and what is to be done or shown. */
export type CallOutcome =
  | { kind: 'told'; result: string }
  | { kind: 'edits'; result: string; chapterId: Id; edits: ProposedEdit[] }
  | { kind: 'action'; action: ChatAction }
  | { kind: 'failed'; result: string; action?: ChatAction; problem?: string }

/** Actions that are work of their own, begun once she has finished answering. */
const LONG: ReadonlySet<ChatAction['action']> = new Set(['summarize', 'draft_scene', 'rehearse', 'read_book', 'read_through', 'proofread', 'wrap_up'])

/** Whether an action is work of its own, to begin once the reply is over. */
export const isLong = (action: ChatAction) => LONG.has(action.action)

/** Whether an action is only offered when it's the model's idea to call it: reading a whole book takes long and may cost, and nothing is remembered without a yes. */
export const isOffer = (action: ChatAction) => action.action === 'read_book' || action.action === 'remember'

const str = (v: unknown) => (typeof v === 'string' ? v : '')

/** A chapter's text in parts of at most `room` characters, broken between paragraphs. */
export function inParts(chapter: string, room: number): string[] {
  const parts: string[] = []
  let part = ''
  for (const line of chapter.split('\n')) {
    if (part && part.length + line.length > room) {
      parts.push(part)
      part = ''
    }
    part += (part && '\n') + line
  }
  return [...parts, part]
}

/** Work out what a call comes to. Nothing is changed here. */
export function answerCall(call: ToolCall, { project, openChapter, canProofread, memory, room }: CallScene): CallOutcome {
  const failed = (result: string): CallOutcome => ({ kind: 'failed', result })
  if (call.unreadable) return failed('The arguments weren’t valid JSON, so nothing was done. Call it again.')
  const { args } = call

  const named = str(args.chapter).trim()
  const chapter = named ? findChapter(project, named) : openChapter ? project.chapters[openChapter] : undefined
  const noChapter = () => failed(named ? `There's no chapter called “${named}”. The chapters: ${chapterNames(project)}` : `No chapter is open. Say which one: ${chapterNames(project)}`)

  switch (call.name) {
    case 'read_chapter': {
      if (!chapter) return noChapter()
      const words = docToText(chapter.content).trim()
      if (!words) return { kind: 'told', result: `“${chapter.title}” is empty so far.` }
      const parts = inParts(words, room)
      const part = Math.min(parts.length, Math.max(1, Number(args.part) || 1))
      return { kind: 'told', result: `“${chapter.title}”${parts.length > 1 ? `, part ${part} of ${parts.length}` : ''}:\n"""${parts[part - 1]}"""` }
    }
    case 'look_up': {
      const name = str(args.name).trim()
      if (!name) {
        const entries = Object.values(project.codex).map((e) => e.name.trim()).filter(Boolean)
        return { kind: 'told', result: `Codex entries: ${entries.join(', ') || 'none yet'}.\nChapters: ${chapterNames(project)}`.slice(0, room) }
      }
      const entry = findEntry(project, name)
      if (!entry) return failed(`There's no “${name}” in the codex. Look up with no name to see every entry.`)
      const links = linksTold(project, openChapter ?? null)
        .filter((r) => r.from === entry.id || r.to === entry.id)
        .map((r) => {
          const other = r.from === entry.id ? r.to : r.from
          return `- ${project.codex[other]?.name ?? project.chapters[other]?.title ?? 'something'}: ${[r.says, r.note].filter((s) => s?.trim()).join('. ') || 'linked'}`
        })
      return { kind: 'told', result: [formatEntry(entry, project.kinds), ...(links.length ? ['Linked to:', ...links] : [])].join('\n').slice(0, room) }
    }
    case 'edit_text': {
      if (!chapter) return noChapter()
      const asked = editsFrom(Array.isArray(args.edits) ? args.edits : [args])
      if (!asked.length) return failed('There were no usable changes in that. Each needs a quote and its replacement, and they must differ.')
      const lines = docToText(chapter.content).split('\n')
      const there = (quote: string) => lines.some((l) => locateQuote(l, quote))
      const found: ProposedEdit[] = []
      const missing: string[] = []
      for (const edit of asked) {
        // Words copied from several paragraphs are changed paragraph by paragraph.
        const each = there(edit.quote) ? [edit] : pairParagraphs(edit.quote, edit.replacement).map((p) => ({ ...p, note: edit.note }))
        if (each.every((e) => there(e.quote))) found.push(...each)
        else missing.push(edit.quote)
      }
      const lost = missing.map((q) => `Not found in “${chapter.title}”: “${q.slice(0, 80)}”.`).join(' ')
      if (!found.length) return failed(`Nothing was marked. ${lost} Copy the words exactly as they are, from within one paragraph${openChapter === chapter.id ? '' : ', and name the right chapter'}.`)
      return {
        kind: 'edits',
        chapterId: chapter.id,
        edits: found,
        result: `${found.length === 1 ? 'The change is' : `${found.length} changes are`} marked in the chapter, waiting for the writer to accept or not. ${lost} Don't repeat them in your answer.`,
      }
    }
    case 'add_prose': {
      if (!chapter) return noChapter()
      const prose = str(args.text).trim()
      if (!prose) return failed('There was no text in that.')
      const after = str(args.after).trim()
      if (after && !docToText(chapter.content).split('\n').some((l) => locateQuote(l, after))) return failed(`“${after.slice(0, 80)}” isn't in “${chapter.title}”. Copy the words exactly, or leave out \`after\` for the end of the chapter.`)
      return {
        kind: 'edits',
        chapterId: chapter.id,
        edits: [{ quote: after, replacement: prose, note: '', add: true }],
        result: `The writer can see it in the chapter, ${after ? 'after those words' : 'at the end'}, and can add it or not. Don't repeat it in your answer.`,
      }
    }
  }

  const action = actionFromCall(call)
  if (!action) return failed(chatTools(memory).some((t) => t.name === call.name) ? 'Something it needs was missing, so nothing was done. Call it again with everything it requires.' : `There's no tool called “${call.name}”.`)
  if (action.action === 'remember' && !memory) return failed('Memory is off, so nothing was kept. The writer can turn it on in Settings → Companion.')
  const plan = planAction(project, action, canProofread, [], openChapter)
  if (!plan.ok) return { kind: 'failed', action, problem: plan.problem, result: `Not done: ${plan.problem}` }
  return { kind: 'action', action }
}

function chapterNames(project: Project): string {
  return project.chapterOrder.flatMap((id, i) => (project.chapters[id] ? [`${i + 1}. “${project.chapters[id].title || 'Untitled'}”`] : [])).join(', ') || 'none yet'
}

const TAGGED = /<tool_call>\s*([\s\S]*?)\s*(?:<\/tool_call>|$)/gi

/**
 * Tool calls a model wrote out in its reply rather than made:
 * `<tool_call>{"name": …}</tool_call>`, or a reply that is only such an object.
 * @returns the calls, and the reply without them.
 */
export function writtenCalls(reply: string, tools: ToolSpec[]): { calls: ToolCall[]; text: string } {
  const calls: ToolCall[] = []
  const read = (json: string): boolean => {
    let data: unknown
    try {
      data = JSON.parse(json)
    } catch {
      return false
    }
    const list = (Array.isArray(data) ? data : [data]) as Record<string, unknown>[]
    const made = list.flatMap((o) => {
      const args = o?.arguments ?? o?.parameters ?? {}
      return tools.some((t) => t.name === o?.name) && typeof args === 'object' && args ? [{ name: o.name as string, args: args as Record<string, unknown> }] : []
    })
    if (!made.length || made.length !== list.length) return false
    for (const m of made) calls.push({ id: `written_${calls.length + 1}`, ...m })
    return true
  }
  const text = reply.replace(TAGGED, (_all, json: string) => {
    read(json)
    return ''
  })
  if (calls.length || text !== reply) return { calls, text: text.trim() }
  const bare = /^\s*(?:```(?:json)?\s*)?([[{][\s\S]*[\]}])\s*(?:```)?\s*$/.exec(reply)
  return bare && read(bare[1]) ? { calls, text: '' } : { calls: [], text: reply }
}
