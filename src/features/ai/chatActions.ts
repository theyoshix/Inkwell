/**
 * Chat that does things: the pure parts. Asked to ("add Wren as a
 * character", "link Voss and Mira"), the companion answers with what she'd do
 * and a fenced block of actions:
 *
 * ```actions
 * [{"action": "add_entry", "name": "Wren", "kind": "character", "summary": "…"}]
 * ```
 *
 * What she's asked to do is done straight away, as an undoable step, and shows
 * as a card saying what was done, with Undo (runActions.ts). Here: the list of actions she may ask for, reading them
 * out of a reply, and checking each against the project, so the card can say
 * exactly what will happen, or why it can't.
 *
 * Two ways in, one set of cards: the actions go as native tools
 * (`ACTION_TOOLS`, calls read by `actionFromCall`; chatTools.ts adds the ones
 * for reading and changing text); a model or server that can't take tools
 * writes the fenced block, which nearly any can (providers/toolSupport.ts).
 */
import { linksBetween, twinLink } from '@/domain/links'
import type { BuiltinKind, Id, Project, SynopsisKind } from '@/domain/types'
import { toRead } from '@/features/bookRead/bookRead'
import { linesOf } from '@/features/rehearsal/voice'
import { sceneBrief } from '@/features/sceneDraft/sceneBrief'
import { docToText } from '@/lib/text/words'
import { cleanMemory, REMEMBER_HINT } from '@/features/memory/memory'
import type { ToolCall, ToolSpec } from './providers'

/** An action as the companion asked for it (validated shape, names not yet looked up). */
export type ChatAction =
  | { action: 'add_entry'; name: string; kind: BuiltinKind; summary: string; aliases: string[] }
  | { action: 'update_entry'; name: string; summary?: string; aliases: string[]; details: Record<string, string> }
  | { action: 'link'; from: string; to: string; label: string }
  | { action: 'add_note'; text: string }
  | { action: 'open_chapter'; title: string }
  /** `chapter`: one to open first; without it, the open one. */
  | { action: 'proofread'; scope: 'chapter' | 'selection'; chapter?: string }
  | { action: 'read_through'; chapter?: string; focus?: string }
  | { action: 'add_ideas'; ideas: string[] }
  | { action: 'remember'; text: string; about: 'book' | 'you' }
  | { action: 'summarize'; chapter?: string }
  | { action: 'draft_scene'; chapter?: string; scene?: number; brief?: string; words?: number }
  | { action: 'rehearse'; names: string[]; as?: string; chapter?: string; setup?: string }
  | { action: 'read_book'; fresh?: boolean }
  // These come only from Inkwell itself (requests.ts, summarize.ts); models aren't offered them.
  | { action: 'keep_synopsis'; chapterId: Id; text: string }
  | { action: 'synopsis'; kind: SynopsisKind }
  | { action: 'read_aloud' }
  | { action: 'wrap_up' }

/** What an action will do in this project, for its card; or why it can't. */
export type ActionPlan =
  | { ok: true; title: string; detail?: string; waitsFor?: string }
  | { ok: false; title: string; problem: string }

/**
 * Plan a reply's actions in order: each one may name an entry an earlier one
 * adds (only those still waiting count; `waiting[i]` false means done or skipped).
 */
export function planActions(project: Project, actions: ChatAction[], canProofread = true, waiting: boolean[] = actions.map(() => true), openChapter?: Id): ActionPlan[] {
  const upcoming: string[] = []
  return actions.map((action, i) => {
    const plan = planAction(project, action, canProofread, upcoming, openChapter)
    if (plan.ok && waiting[i] && action.action === 'add_entry') upcoming.push(action.name)
    return plan
  })
}

/** The actions, as the prompt lists them for the model. */
const CATALOG = [
  '{"action": "add_entry", "name": "…", "kind": "character" | "location" | "item" | "faction" | "lore", "summary": "one or two sentences", "aliases": ["other names"]}',
  '{"action": "update_entry", "name": "an existing entry", "summary": "replaces the summary (optional)", "aliases": ["names to add"], "details": {"Role": "…"}}',
  '{"action": "link", "from": "entry or chapter", "to": "entry or chapter", "label": "how they relate (optional)"}',
  '{"action": "add_note", "text": "a note for the canvas"}',
  '{"action": "open_chapter", "title": "a chapter title"}',
  '{"action": "proofread", "scope": "chapter" | "selection"}',
  '{"action": "add_ideas", "ideas": ["one idea per card", "…"]}',
  '{"action": "read_through", "chapter": "a chapter title (optional: the open one)", "focus": "what to look for (optional)"}',
  '{"action": "summarize", "chapter": "a chapter title (optional: the open one)"}',
  '{"action": "draft_scene", "chapter": "a chapter title (optional: the open one)", "scene": 2, "brief": "what happens, if the writer said (optional)"}',
  '{"action": "rehearse", "names": ["a character to talk with, or two to put in a scene"], "setup": "what the scene is (optional)"}',
  '{"action": "read_book"}',
]

/** The remember action, offered only while memory is on (features/memory). */
const REMEMBER_ENTRY = '{"action": "remember", "text": "what to remember, in a sentence", "about": "book" | "you"}'

/**
 * The system-prompt section that says what she can do and how to ask for it.
 * @param memory - Memory is on: she may offer to remember things.
 */
export function actionInstructions(memory = false): string {
  return [
    'You can also do things in the project when the writer asks you to (add or update codex entries, link them, add a note, put ideas on the ideas board, open a chapter, proofread, read a chapter and leave notes in its margin, read a chapter and write its summary, write a first draft of a scene from its summary, start a rehearsal where the writer talks with a character, read the whole book for contradictions, dropped threads and plot holes).',
    'Only when they ask. Say in a sentence what you are doing, then list the actions in a fenced block:',
    '```actions',
    '[{"action": "add_entry", "name": "Wren", "kind": "character", "summary": "A courier who owes Mira a favour."}]',
    '```',
    'They are done as soon as you finish, and the writer can undo them. Use names exactly as they are in the story. The actions:',
    ...CATALOG,
    ...(memory ? [REMEMBER_ENTRY, REMEMBER_HINT] : []),
  ].join('\n')
}

const KINDS = ['character', 'location', 'item', 'faction', 'lore']
const text = (description: string) => ({ type: 'string', description })
const object = (properties: Record<string, unknown>, required: string[]) => ({ type: 'object', properties, required })

/** The actions as native tools, for providers that call tools well. Same names and arguments as the text block. */
export const ACTION_TOOLS: ToolSpec[] = [
  {
    name: 'add_entry',
    description: 'Add a codex entry (a character, place, item, faction or piece of lore). Only when the writer asks.',
    parameters: object(
      {
        name: text('The name as it is written in the story'),
        kind: { type: 'string', enum: KINDS },
        summary: text('One or two sentences'),
        aliases: { type: 'array', items: { type: 'string' }, description: 'Other names they go by' },
      },
      ['name', 'kind'],
    ),
  },
  {
    name: 'update_entry',
    description: 'Change an existing codex entry: replace its summary, add names, set details.',
    parameters: object(
      {
        name: text('The entry, by name or alias'),
        summary: text('Replaces the summary'),
        aliases: { type: 'array', items: { type: 'string' }, description: 'Names to add' },
        details: { type: 'object', additionalProperties: { type: 'string' }, description: 'Labelled details, e.g. {"Role": "smuggler"}' },
      },
      ['name'],
    ),
  },
  {
    name: 'link',
    description: 'Link two codex entries or chapters on the story map.',
    parameters: object({ from: text('An entry or chapter'), to: text('An entry or chapter'), label: text('How they relate (optional)') }, ['from', 'to']),
  },
  { name: 'add_note', description: 'Add a note to the canvas.', parameters: object({ text: text('The note') }, ['text']) },
  { name: 'open_chapter', description: 'Open a chapter in the writing view.', parameters: object({ title: text('Its title, or "chapter 2"') }, ['title']) },
  {
    name: 'proofread',
    description: 'Check the open chapter or the selection for errors. Always use this when asked to proofread; it marks them itself.',
    parameters: object({ scope: { type: 'string', enum: ['chapter', 'selection'] } }, ['scope']),
  },
  {
    name: 'add_ideas',
    description: 'Put ideas on the ideas board (brainstorming kept apart from the story map), one card each. When the writer asks for ideas to keep.',
    parameters: object({ ideas: { type: 'array', items: { type: 'string' }, description: 'One idea per card, a sentence or two each' } }, ['ideas']),
  },
  {
    name: 'read_through',
    description: 'Read a chapter and leave notes in its margin, as comments on passages.',
    parameters: object({ chapter: text('A chapter title, or "chapter 4"; the open chapter if left out'), focus: text('What to look for (optional)') }, []),
  },
  {
    name: 'summarize',
    description: "Read a whole chapter and write its summary, which the writer can keep as its synopsis.",
    parameters: object({ chapter: text('A chapter title, or "chapter 4"; the open chapter if left out') }, []),
  },
  {
    name: 'draft_scene',
    description: "Write a first draft of a scene from its summary in the outline, for the writer to put in or not.",
    parameters: object(
      {
        chapter: text('A chapter title, or "chapter 4"; the open chapter if left out'),
        scene: { type: 'integer', description: "The scene's number in the chapter" },
        brief: text('What happens in it, if the writer said (optional)'),
      },
      [],
    ),
  },
  {
    name: 'rehearse',
    description: 'Start a rehearsal: the writer talks with a character, or puts two in a scene, to find out how they talk.',
    parameters: object({ names: { type: 'array', items: { type: 'string' }, description: 'One or two characters, by name' }, setup: text('What the scene is (optional)') }, ['names']),
  },
  { name: 'read_book', description: 'Read the whole book, in the background, for contradictions, dropped threads and plot holes. When the writer asks about the book as a whole.', parameters: object({}, []) },
]

/** The remember action as a native tool (offered only while memory is on). */
export const REMEMBER_TOOL: ToolSpec = {
  name: 'remember',
  description: 'Remember something the writer asked you to keep, about this book or about them. Only when they ask.',
  parameters: object({ text: text('What to remember, in a sentence'), about: { type: 'string', enum: ['book', 'you'] } }, ['text']),
}

/** The system-prompt section when she has tools. */
export function toolInstructions(memory = false): string {
  return [
    ...(memory ? [REMEMBER_HINT] : []),
    'You have tools to read and change the book. When the writer asks for something a tool does, call it right away, without asking first: everything can be undone. Never say something is done unless a tool did it. When they are only talking, just talk.',
    'To change words that are in a chapter, call edit_text; for new prose in the book, add_prose. The writer sees both in the chapter and accepts them or not, so do not paste them in your answer.',
    'When you are done, say in a sentence or two what you did.',
  ].join('\n')
}

/** A native tool call as an action, or null if it isn't a usable one. */
export function actionFromCall(call: Pick<ToolCall, 'name' | 'args'>): ChatAction | null {
  return toAction({ ...call.args, action: call.name })
}

const OPEN = /```\s*actions\b/i

/**
 * Split a reply into what the chat shows and the actions it asks for. Works
 * while streaming: from the opening fence on nothing is shown, and `pending`
 * says the actions are still arriving.
 */
export function splitActions(reply: string): { text: string; actions: ChatAction[]; pending: boolean } {
  const open = OPEN.exec(reply)
  if (!open) return { text: reply, actions: [], pending: false }
  const rest = reply.slice(open.index + open[0].length)
  const close = rest.indexOf('```')
  const text = (reply.slice(0, open.index) + (close === -1 ? '' : rest.slice(close + 3))).trim()
  if (close === -1) return { text, actions: [], pending: true }
  return { text, actions: parseActions(rest.slice(0, close)), pending: false }
}

/** Words models use for the kinds, mapped onto ours. */
const KIND_WORDS: Record<string, BuiltinKind> = {
  character: 'character', person: 'character', people: 'character', creature: 'character',
  location: 'location', place: 'location', setting: 'location',
  item: 'item', object: 'item', thing: 'item', artifact: 'item', artefact: 'item',
  faction: 'faction', group: 'faction', organization: 'faction', organisation: 'faction',
  lore: 'lore', history: 'lore', concept: 'lore', world: 'lore', event: 'lore',
}

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
const strings = (v: unknown) => (Array.isArray(v) ? v.map(str).filter(Boolean) : typeof v === 'string' && v.trim() ? [v.trim()] : [])

/** Read one item into an action, or null if it isn't a usable one. */
function toAction(o: Record<string, unknown>): ChatAction | null {
  const name = str(o.action ?? o.type ?? o.tool).toLowerCase()
  switch (name) {
    case 'add_entry': {
      const entryName = str(o.name)
      if (!entryName) return null
      return { action: 'add_entry', name: entryName, kind: KIND_WORDS[str(o.kind).toLowerCase()] ?? 'character', summary: str(o.summary), aliases: strings(o.aliases) }
    }
    case 'update_entry': {
      const entryName = str(o.name)
      if (!entryName) return null
      const details: Record<string, string> = {}
      if (o.details && typeof o.details === 'object' && !Array.isArray(o.details)) {
        for (const [k, v] of Object.entries(o.details)) if (k.trim() && str(v)) details[k.trim()] = str(v)
      }
      const summary = str(o.summary)
      const aliases = strings(o.aliases)
      if (!summary && !aliases.length && !Object.keys(details).length) return null
      return { action: 'update_entry', name: entryName, summary: summary || undefined, aliases, details }
    }
    case 'link': {
      const from = str(o.from)
      const to = str(o.to)
      return from && to ? { action: 'link', from, to, label: str(o.label) } : null
    }
    case 'add_note': {
      const text = str(o.text)
      return text ? { action: 'add_note', text } : null
    }
    case 'open_chapter': {
      const title = str(o.title ?? o.name)
      return title ? { action: 'open_chapter', title } : null
    }
    case 'proofread':
      return { action: 'proofread', scope: str(o.scope).toLowerCase() === 'selection' ? 'selection' : 'chapter' }
    case 'add_ideas': {
      const list = Array.isArray(o.ideas) ? o.ideas : typeof o.text === 'string' ? [o.text] : []
      const ideas = list.filter((i): i is string => typeof i === 'string').map((i) => i.trim()).filter(Boolean).slice(0, 20)
      return ideas.length ? { action: 'add_ideas', ideas } : null
    }
    case 'read_through': {
      const chapter = str(o.chapter ?? o.title)
      const focus = str(o.focus)
      return { action: 'read_through', ...(chapter && { chapter }), ...(focus && { focus }) }
    }
    case 'summarize': {
      const chapter = str(o.chapter ?? o.title)
      return { action: 'summarize', ...(chapter && { chapter }) }
    }
    case 'draft_scene': {
      const chapter = str(o.chapter ?? o.title)
      const scene = Number(o.scene)
      const brief = str(o.brief)
      return { action: 'draft_scene', ...(chapter && { chapter }), ...(Number.isInteger(scene) && scene > 0 && { scene }), ...(brief && { brief }) }
    }
    case 'read_book':
      return { action: 'read_book' }
    case 'rehearse': {
      const names = strings(o.names ?? o.name).slice(0, 2)
      const setup = str(o.setup)
      return names.length ? { action: 'rehearse', names, ...(setup && { setup }) } : null
    }
    case 'remember': {
      const memory = cleanMemory(str(o.text ?? o.memory))
      return memory ? { action: 'remember', text: memory, about: str(o.about ?? o.place).toLowerCase() === 'you' ? 'you' : 'book' } : null
    }
    default:
      return null
  }
}

/** Read the block's JSON into actions (an array, or one object), dropping what isn't usable. */
export function parseActions(block: string): ChatAction[] {
  let data: unknown
  try {
    const trimmed = block.trim()
    const start = trimmed.search(/[[{]/)
    data = JSON.parse(start > 0 ? trimmed.slice(start) : trimmed)
  } catch {
    return []
  }
  const list = Array.isArray(data) ? data : [data]
  return list.flatMap((item) => (item && typeof item === 'object' ? [toAction(item as Record<string, unknown>)].filter((a): a is ChatAction => !!a) : []))
}

const fold = (s: string) => s.trim().toLowerCase().replace(/[‘’]/g, "'")

/** The codex entry called `name` (or with it as an alias), ignoring case. */
export function findEntry(project: Project, name: string) {
  const want = fold(name)
  const entries = Object.values(project.codex)
  return entries.find((e) => fold(e.name) === want) ?? entries.find((e) => e.aliases.some((a) => fold(a) === want))
}

/** The chapter titled `title` (ignoring case), or by number ("chapter 2", "2"). */
export function findChapter(project: Project, title: string) {
  const want = fold(title)
  const chapters = project.chapterOrder.map((id) => project.chapters[id]).filter(Boolean)
  const byTitle = chapters.find((c) => fold(c.title) === want)
  if (byTitle) return byTitle
  const n = /^(?:chapter\s*)?(\d+)$/.exec(want)
  return n ? chapters[Number(n[1]) - 1] : undefined
}

/** An entry or chapter by name, for links; or one an earlier action in the same reply adds (`upcoming`). */
function findCard(project: Project, name: string, upcoming: string[]): { id: Id; name: string; upcoming?: boolean } | undefined {
  const entry = findEntry(project, name)
  if (entry) return { id: entry.id, name: entry.name }
  const chapter = findChapter(project, name)
  if (chapter) return { id: chapter.id, name: chapter.title || 'Untitled chapter' }
  const added = upcoming.find((n) => fold(n) === fold(name))
  return added ? { id: `upcoming:${fold(added)}`, name: added, upcoming: true } : undefined
}

const KIND_LABEL: Record<BuiltinKind, string> = { character: 'character', location: 'place', item: 'item', faction: 'faction', lore: 'lore entry' }
const clip = (s: string, n = 140) => (s.length > n ? `${s.slice(0, n - 1)}…` : s)

/**
 * What `action` would do in `project`, in plain words for its card, or why
 * it can't (a name that isn't there, an entry that already exists).
 * `canProofread`: a chapter is open in the writing view. `upcoming`: names
 * that earlier actions in the same reply will add, so a link to one of them
 * is fine once that's done (`waitsFor`). `openChapter`: the one being
 * written, for what can leave its chapter out.
 */
export function planAction(project: Project, action: ChatAction, canProofread = true, upcoming: string[] = [], openChapter?: Id): ActionPlan {
  switch (action.action) {
    case 'add_entry': {
      const title = `Add ${KIND_LABEL[action.kind]} “${action.name}”`
      const existing = findEntry(project, action.name)
      if (existing) return { ok: false, title, problem: `“${existing.name}” is already in the codex.` }
      const aka = action.aliases.length ? `Also called ${action.aliases.join(', ')}. ` : ''
      return { ok: true, title, detail: clip(aka + action.summary) || undefined }
    }
    case 'update_entry': {
      const entry = findEntry(project, action.name)
      const title = `Update “${entry?.name ?? action.name}”`
      const later = !entry && upcoming.find((n) => fold(n) === fold(action.name))
      if (!entry && !later) return { ok: false, title, problem: `There's no “${action.name}” in the codex.` }
      const parts = [
        action.summary && `Summary: ${action.summary}`,
        action.aliases.length && `Add names: ${action.aliases.join(', ')}`,
        ...Object.entries(action.details).map(([k, v]) => `${k}: ${v}`),
      ].filter(Boolean)
      return { ok: true, title, detail: clip(parts.join(' · '), 200), waitsFor: later || undefined }
    }
    case 'link': {
      const from = findCard(project, action.from, upcoming)
      const to = findCard(project, action.to, upcoming)
      const title = `Link “${from?.name ?? action.from}” and “${to?.name ?? action.to}”`
      if (!from || !to) return { ok: false, title, problem: `There's no “${!from ? action.from : action.to}” in the codex or the chapters.` }
      if (from.id === to.id) return { ok: false, title, problem: 'That links a card to itself.' }
      if (twinLink(project, from.id, to.id, action.label) || (!action.label.trim() && linksBetween(project, from.id, to.id).length)) {
        return { ok: false, title, problem: 'They are already linked.' }
      }
      const waitsFor = from.upcoming ? from.name : to.upcoming ? to.name : undefined
      return { ok: true, title, detail: action.label ? `As “${action.label}”` : undefined, waitsFor }
    }
    case 'add_note':
      return { ok: true, title: 'Add a note to the canvas', detail: clip(action.text, 200) }
    case 'open_chapter': {
      const chapter = findChapter(project, action.title)
      const title = `Open “${chapter?.title ?? action.title}”`
      return chapter ? { ok: true, title } : { ok: false, title, problem: `There's no chapter called “${action.title}”.` }
    }
    case 'proofread': {
      if (action.chapter) {
        const chapter = findChapter(project, action.chapter)
        const title = `Proofread “${chapter?.title || action.chapter}”`
        return chapter ? { ok: true, title } : { ok: false, title, problem: `There's no chapter called “${action.chapter}”.` }
      }
      const title = action.scope === 'selection' ? 'Proofread the selection' : 'Proofread this chapter'
      return canProofread ? { ok: true, title } : { ok: false, title, problem: 'Open a chapter to proofread it.' }
    }
    case 'add_ideas':
      return {
        ok: true,
        title: action.ideas.length === 1 ? 'Put an idea on the ideas board' : `Put ${action.ideas.length} ideas on the ideas board`,
        detail: action.ideas.map((i) => `• ${clip(i, 120)}`).join('\n'),
      }
    case 'remember':
      return { ok: true, title: action.about === 'you' ? 'Remember, about you' : 'Remember, about this book', detail: clip(action.text, 200) }
    case 'summarize': {
      if (!action.chapter) return canProofread ? { ok: true, title: 'Summarize this chapter' } : { ok: false, title: 'Summarize this chapter', problem: 'Name a chapter, or open one first.' }
      const chapter = findChapter(project, action.chapter)
      const title = `Summarize “${chapter?.title ?? action.chapter}”`
      if (!chapter) return { ok: false, title, problem: `There's no chapter called “${action.chapter}”.` }
      return docToText(chapter.content).trim() ? { ok: true, title } : { ok: false, title, problem: 'It’s empty so far.' }
    }
    case 'draft_scene': {
      const chapter = action.chapter ? findChapter(project, action.chapter) : openChapter ? project.chapters[openChapter] : undefined
      if (!chapter) return { ok: false, title: 'Draft a scene', problem: action.chapter ? `There's no chapter called “${action.chapter}”.` : 'Name a chapter, or open one first.' }
      const brief = sceneBrief(project, { ...action, chapterId: chapter.id })
      if ('problem' in brief) return { ok: false, title: `Draft ${action.scene ? `scene ${action.scene} of ` : ''}“${chapter.title || 'Untitled'}”`, problem: brief.problem }
      const cast = brief.cast.filter((e) => e !== brief.pov && e.name.trim()).slice(0, 4).map((e) => e.name)
      const detail = [
        clip(brief.plan.replace(/\s*\n\s*/g, ' '), 240),
        [brief.pov && `Seen through ${brief.pov.name}`, cast.length && `With ${cast.join(', ')}`, brief.written ? `Carries on from the ${brief.written.toLocaleString()} words there, for about ${brief.words}` : `About ${brief.words} words`].filter(Boolean).join(' · '),
      ].join('\n')
      return { ok: true, title: `Draft ${brief.label}`, detail }
    }
    case 'read_book': {
      const title = 'Read the whole book'
      const { written, changed } = toRead(project, action.fresh)
      if (!written.length) return { ok: false, title, problem: 'Nothing is written yet.' }
      const words = written.reduce((n, id) => n + (project.chapters[id].wordCount || 0), 0)
      const chapters = `${written.length === 1 ? 'One chapter' : `${written.length.toLocaleString()} chapters`}${words ? `, ${words.toLocaleString()} words` : ''}`
      const what = !changed.length
        ? 'Nothing has changed since last time, so only the notes from then are gone over again'
        : changed.length < written.length
          ? `Only the ${changed.length === 1 ? 'chapter that is' : `${changed.length} chapters that are`} new or changed since last time, of ${written.length}`
          : chapters
      return { ok: true, title, detail: `For contradictions, dropped threads and plot holes. ${what}.\nMany requests to your model, so a long book takes a while. You can go on writing.` }
    }
    case 'rehearse': {
      const cast = [...new Set(action.names.map((n) => findEntry(project, n)))]
      const names = cast.map((e, i) => e?.name || action.names[i]).join(' and ')
      const title = cast.length > 1 ? `Put ${names} in a scene` : `Talk with ${names}${action.as ? ` as ${action.as}` : ''}`
      const missing = [...action.names, ...(action.as ? [action.as] : [])].find((n) => !findEntry(project, n))
      if (missing) return { ok: false, title, problem: `There's no “${missing}” in the codex.` }
      const chapter = action.chapter ? findChapter(project, action.chapter) : openChapter ? project.chapters[openChapter] : undefined
      if (action.chapter && !chapter) return { ok: false, title, problem: `There's no chapter called “${action.chapter}”.` }
      const voices = cast.map((e) => {
        const n = linesOf(project, e!.id, chapter?.id).length
        const from = n ? `their card and ${n === 1 ? 'one line' : `${n.toLocaleString()} lines`} of theirs` : 'their card alone: no lines of theirs yet'
        return cast.length > 1 ? `${e!.name} from ${from}` : `Voiced from ${from}`
      })
      return { ok: true, title, detail: [action.setup && clip(action.setup, 240), [...voices, chapter && `As of “${chapter.title || 'Untitled'}”`].filter(Boolean).join(' · ')].filter(Boolean).join('\n') }
    }
    case 'keep_synopsis': {
      const chapter = project.chapters[action.chapterId]
      const title = `Keep it as the synopsis of “${chapter?.title ?? 'a chapter'}”`
      if (!chapter) return { ok: false, title, problem: 'That chapter isn’t in the book any more.' }
      const now = chapter.synopsis.trim()
      return { ok: true, title, detail: now && now !== action.text ? `Instead of: ${clip(now)}` : undefined }
    }
    case 'synopsis':
      return { ok: true, title: `Open the synopsis window, on the ${{ page: 'one page', long: 'longer one', blurb: 'blurb' }[action.kind]}`, detail: 'It gathers one from your chapter synopses, for you to work on' }
    case 'read_aloud':
      return canProofread ? { ok: true, title: 'Read aloud', detail: 'Your selection, or from the cursor on' } : { ok: false, title: 'Read aloud', problem: 'Open a chapter to hear it.' }
    case 'wrap_up':
      return canProofread ? { ok: true, title: 'Sum up what you wrote here today' } : { ok: false, title: 'Sum up what you wrote today', problem: 'Open the chapter you wrote in first.' }
    case 'read_through': {
      const detail = action.focus ? `Looking for: ${clip(action.focus, 200)}` : 'Notes in the margin, as comments'
      if (!action.chapter) {
        const title = 'Read this chapter and leave notes'
        return canProofread ? { ok: true, title, detail } : { ok: false, title, problem: 'Name a chapter, or open one first.' }
      }
      const chapter = findChapter(project, action.chapter)
      const title = `Read “${chapter?.title ?? action.chapter}” and leave notes`
      return chapter ? { ok: true, title, detail } : { ok: false, title, problem: `There's no chapter called “${action.chapter}”.` }
    }
  }
}
