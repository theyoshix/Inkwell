/**
 * Plain requests: a message that is only a request Inkwell knows ("summarize
 * this chapter", "open chapter 3") is understood here, without a model, so it
 * works the same whichever one is used. Actions still end in a card to
 * confirm. Anything looser returns null and goes to the model as a message.
 * Pure.
 */
import { linksBetween } from '@/domain/links'
import type { BuiltinKind, Id, Project, SynopsisKind } from '@/domain/types'
import { cleanMemory } from '@/features/memory/memory'
import { plain } from '@/features/savedPrompts/savedPrompts'
import { ASK_ANSWERS, isSampleStory } from '@/features/sampleHunt/planted'
import { scenesToDraft } from '@/features/sceneDraft/sceneBrief'
import { findChapter, findEntry, type ChatAction } from './chatActions'

/** What a request may refer to. */
export interface RequestScene {
  project: Project
  /** The chapter open for writing, if any. */
  openChapter?: Id
  /** The number of the scene the cursor is in, in the open chapter. */
  openScene?: number
  /** The selected text, or ''. */
  selection: string
  /** The companion's name, which may come first ("Lunaris, …"). */
  companion: string
  /** Memory is on, so "remember that…" can be done. */
  memory: boolean
}

/** Something she's asked to write or say, where the answer is the result. */
export type AskKind = 'continue' | 'continueHere' | 'feedback' | 'brainstorm' | 'rehearsal' | 'findings' | 'answers'

/** What a message asks for: actions to confirm (usually one), or a question asked with what it needs. */
export type PlainRequest = { actions: ChatAction[] } | { ask: AskKind }

const HELP = /^(?:help(?: me)?|what can (?:you do|i ask(?: you)?|i say|you help(?: me)? with)|what do you do|\?+)$/

/** Whether a message is only a call for help, which Inkwell always answers itself. */
export function isHelp(message: string): boolean {
  const said = message.trim().replace(/^\/\s*/, '')
  return HELP.test(plain(said) || said)
}

const NUMBERS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty']

const KINDS: Record<string, BuiltinKind> = {
  character: 'character', person: 'character', place: 'location', location: 'location', item: 'item', object: 'item', faction: 'faction', group: 'faction', 'lore entry': 'lore', 'piece of lore': 'lore',
}
const KIND = Object.keys(KINDS).join('|')

const THIS_CHAPTER = /^(?:this|the|my|(?:the|my) (?:open|current)|this whole|the whole) chapter$/
const THIS_PASSAGE = /^(?:(?:this|the|my) (?:selection|passage|paragraph|selected text)|what i(?:'ve)? selected)$/

/** "Chapter three" and "chapter 3" as 3. */
function chapterNumber(said: string): number | null {
  const m = /^chapter (?:number )?(\d{1,4}|[a-z]+)$/.exec(said)
  if (!m) return null
  const n = /^\d/.test(m[1]) ? Number(m[1]) : NUMBERS.indexOf(m[1]) + 1
  return n > 0 ? n : null
}

/** A chapter the way `findChapter` finds it again: its title, or its number when others share the title. */
function chapterRef(project: Project, id: Id): string {
  const title = project.chapters[id]?.title.trim() ?? ''
  return title && findChapter(project, title)?.id === id ? title : `chapter ${project.chapterOrder.indexOf(id) + 1}`
}

/** What a chapter is called in a request: `{}` for the open one when none is open, null when it isn't a chapter. */
function chapterIn(said: string, { project, openChapter, selection }: RequestScene): { id?: Id; chapter?: string } | null {
  const open = openChapter ? { id: openChapter, chapter: chapterRef(project, openChapter) } : {}
  if (THIS_CHAPTER.test(said) || (said === 'this' && openChapter && !selection.trim())) return open
  const order = project.chapterOrder
  const here = openChapter ? order.indexOf(openChapter) : -1
  const place = /^(?:the )?(first|last|next|previous) chapter$/.exec(said)?.[1]
  if (place) {
    const id = { first: order[0], last: order.at(-1), next: here < 0 ? undefined : order[here + 1], previous: here < 1 ? undefined : order[here - 1] }[place]
    return id ? { id, chapter: chapterRef(project, id) } : null
  }
  const named = findChapter(project, said.replace(/^"(.*)"$/, '$1'))
  if (named) return { id: named.id, chapter: chapterRef(project, named.id) }
  const n = chapterNumber(said)
  if (n === null) return null
  // One that isn't there is still a request: the card says so.
  return order[n - 1] ? { id: order[n - 1], chapter: chapterRef(project, order[n - 1]) } : { chapter: `chapter ${n}` }
}

/** The open chapter or the selection, for what only works there. */
function hereOrSelection(said: string, scene: RequestScene): 'chapter' | 'selection' | null {
  const selected = !!scene.selection.trim()
  if (THIS_PASSAGE.test(said)) return selected ? 'selection' : null
  if (said === 'this' && selected) return 'selection'
  const chapter = chapterIn(said, scene)
  return chapter && chapter.id === scene.openChapter ? 'chapter' : null
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** The message without what's only manners: "Hey Lunaris, could you please…". */
function withoutManners(message: string, companion: string): string {
  const name = companion.trim() ? `(?:${escape(companion.trim())}[,:]?\\s+)?` : ''
  return message
    .trim()
    .replace(new RegExp(`^(?:(?:hey|hi|ok|okay)[,\\s]+)?${name}(?:please[,\\s]+)?(?:(?:can|could|would|will) you (?:please )?|i(?:['’]d| would) like you to |i want you to )?`, 'i'), '')
}

/** Requests that carry words of the writer's own, kept as they were written. */
function withWords(text: string, scene: RequestScene): ChatAction | null {
  if (/\?\s*$/.test(text)) return null
  const note = /^(?:(?:add|make|write|leave|take) a note(?:\s*:| that| saying)|note:)\s+([\s\S]+)$/i.exec(text)
  if (note) return { action: 'add_note', text: note[1].trim() }
  const idea = /^(?:(?:add|save|keep) (?:an |this |these )?)?ideas?:\s+([\s\S]+)$/i.exec(text)
  if (idea) return { action: 'add_ideas', ideas: idea[1].split('\n').map((l) => l.replace(/^\s*[-*•]\s+/, '').trim()).filter(Boolean).slice(0, 20) }
  const keep = scene.memory && /^remember(?: that|:)\s+([\s\S]+)$/i.exec(text)
  if (keep) {
    const memory = cleanMemory(keep[1])
    return memory ? { action: 'remember', text: memory, about: /^(?:i|my)\b/i.test(memory) && !/^my (?:book|novel|story)\b/i.test(memory) ? 'you' : 'book' } : null
  }
  return null
}

/** Requests about cards on the story map, by name. */
function withNames(text: string, { project }: RequestScene): ChatAction | null {
  const said = text.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[\s.!?]+$/, '')
  const as = new RegExp(`^(?:add|create) (.+?) (?:to the codex )?as an? (?:new )?(${KIND})$`, 'i').exec(said)
  const called = new RegExp(`^(?:add|create|make) an? (?:new )?(${KIND}) (?:called|named) (.+)$`, 'i').exec(said)
  const found = as ? { name: as[1], kind: as[2] } : called ? { name: called[2], kind: called[1] } : null
  if (found) {
    const name = found.name.replace(/^"(.*)"$/, '$1').trim()
    // "Add the man from the inn as a character" is for the model to work out.
    const isName = name.split(/\s+/).length <= 5 && !/[,;:]|\b(?:from|who|whom|that|which|in|at|with)\b/i.test(name) && !/^(?:an?|this|that|these|those|him|her|it|them|they|he|she|someone|my|our|his|their|every\w*|all|both)\b/i.test(name)
    return isName ? { action: 'add_entry', name, kind: KINDS[found.kind.toLowerCase()], summary: '', aliases: [] } : null
  }
  const link = /^(?:link|connect) (.+?) (?:and|to|with) (.+?)(?: as (.+))?$/i.exec(said)
  if (link) {
    const [from, to] = [link[1], link[2]].map((n) => findEntry(project, n)?.name ?? findChapter(project, n)?.title)
    if (from && to) return { action: 'link', from, to, label: link[3]?.trim() ?? '' }
  }
  return null
}

/** "Draft this scene", "draft scene 2 of Ashfall", "draft this chapter", with what happens after a colon. */
function draftIn(text: string, scene: RequestScene): PlainRequest | null {
  const colon = /^([^:\n]{4,120}):\s+([\s\S]*\S)/.exec(text)
  const said = plain(plain(colon ? colon[1] : text).replace(/(?:,? (?:please|for me|now))+$/, ''))
  const m = /^(?:draft|write|build|make)(?: me)?(?: up)? (?:(?:a|the) (?:first |rough )*draft (?:of|for) )?(.+?)(?: in (?:about |around )?(\d{2,4}) words)?$/.exec(said)
  if (!m) return null
  const rest = { ...(colon && { brief: colon[2].trim() }), ...(m[2] && { words: Number(m[2]) }) }
  const sceneSaid = /^(?:(this|the|my|the current|the next) scene|scene (\d{1,3}|[a-z]+))(?: (?:of|in) (.+))?$/.exec(m[1])
  if (sceneSaid) {
    const [, which, numbered, of] = sceneSaid
    const found = chapterIn(of ?? 'this chapter', scene)
    const number = numbered ? (/^\d/.test(numbered) ? Number(numbered) : NUMBERS.indexOf(numbered) + 1) : scene.openScene && scene.openScene + (which === 'the next' ? 1 : 0)
    if (!found || (numbered && !number) || (which && of && found.id !== scene.openChapter)) return null
    return { actions: [{ action: 'draft_scene', ...(found.chapter && { chapter: found.chapter }), ...(number && { scene: number }), ...rest }] }
  }
  const found = m[1] === 'this' ? null : chapterIn(m[1], scene)
  if (!found) return null
  const scenes = found.id && !colon ? scenesToDraft(scene.project, found.id) : [undefined]
  return { actions: scenes.map((n) => ({ action: 'draft_scene', ...(found.chapter && { chapter: found.chapter }), ...(n && { scene: n }), ...rest })) }
}

/** "Talk to Mira", "interview Mira as Voss in chapter 2", "rehearse Mira and Voss: they meet at the well". */
function rehearseIn(text: string, scene: RequestScene): ChatAction | null {
  const { project } = scene
  const colon = /^([^:\n]{4,160}):\s+([\s\S]*\S)/.exec(text)
  const said = plain(plain(colon ? colon[1] : text).replace(/\?+$/, '').replace(/(?:,? (?:please|for me|now))+$/, ''))
  const lead = "(?:(?:(?:can|could|may) i|let me|let's|i want to|i(?:'d| would) like to) )?"
  const solo = new RegExp(`^${lead}(?:(?:talk|speak|chat) (?:to|with)|interview|rehearse(?: with)?) (.+)$`).exec(said)
  const pair = new RegExp(`^${lead}(?:rehearse (?:with )?(?:a scene (?:between|with) )?(.+)|put (.+?) in(?:to)? a (?:scene|room)|(?:have|let) (.+?) talk(?: to (?:each other|one another))?)(?: together)?$`).exec(said)
  const entry = (n: string) => findEntry(project, n)?.name
  let rest = pair?.slice(1).find(Boolean) ?? solo?.[1]
  if (!rest) return null
  let chapter: string | undefined
  const at = !entry(rest) && /^(.+?),? (?:in|at|as of|during) (.+)$/.exec(rest)
  const where = at && chapterIn(at[2], scene)
  if (at && where) {
    rest = at[1]
    chapter = where.chapter
  }
  const more = { ...(chapter && { chapter }), ...(colon && { setup: colon[2].trim() }) }
  const two = !entry(rest) && pair && /^(.+?) (?:and|with) (.+)$/.exec(rest)
  if (two) {
    const names = [entry(two[1]), entry(two[2])]
    return names[0] && names[1] && names[0] !== names[1] ? { action: 'rehearse', names: names as string[], ...more } : null
  }
  if (!solo) return null
  const as = !entry(rest) && /^(.+?) as (.+)$/.exec(rest)
  const name = entry(as ? as[1] : rest)
  const playing = as ? entry(as[2]) : undefined
  return name && (!as || (playing && playing !== name)) ? { action: 'rehearse', names: [name], ...(playing && { as: playing }), ...more } : null
}

const BOOK = '(?:the|my|this) (?:whole |entire )?(?:book|novel|story|manuscript)'
const TROUBLE = '(?:contradictions?|inconsistenc(?:y|ies)|(?:continuity|consistency)(?: errors| mistakes| problems)?|plot ?holes?|(?:dropped|forgotten|loose) (?:plot ?)?(?:threads?|ends?))'
const TROUBLES = `(?:the |any )?${TROUBLE}(?:(?:, and | and | or |, )(?:the |any )?${TROUBLE})*`
const READ_BOOK = [
  new RegExp(`^(?:re-?read|read(?: through)?|check|go (?:through|over)|look (?:through|over)) ${BOOK}(?: (?:again|through))?(?: (from scratch|afresh))?(?: (?:for|(?:and |to )?(?:look|check|find|looking) ?(?:for)?) ${TROUBLES})?$`),
  new RegExp(`^(?:find|look for|check for|are there)()(?: me)? ${TROUBLES}(?: in ${BOOK})?$`),
]
const FINDINGS = /^(?:(?:show|bring back|open)(?: me)? (?:what you found|(?:the|your) (?:findings|(?:whole[- ]book |book )?read[- ]?through))|what did you find(?: in (?:the|my) book)?)$/
/** The sample story's answers (features/sampleHunt). */
const HIDDEN = /^(?:(?:what|which|where) (?:mistakes |are the mistakes )?(?:are |is |did )?(?:you )?(?:hidden|hide)(?: mistakes)?|(?:show|tell)(?: me)? the (?:answers|hidden mistakes)|what are the hidden mistakes|where are the hidden mistakes)(?: (?:here|in (?:here|this|(?:the|this) (?:book|story|sample story))))?$/

/**
 * What a message asks for, when the whole of it is a request Inkwell knows;
 * null when it's a message for the model. A question about a request
 * ("should I summarize this?") isn't one.
 */
export function plainRequest(message: string, scene: RequestScene): PlainRequest | null {
  const text = withoutManners(message, scene.companion)
  const named = withWords(text, scene) ?? withNames(text, scene)
  if (named) return { actions: [named] }
  const rehearsal = rehearseIn(text, scene)
  if (rehearsal) return { actions: [rehearsal] }
  const draft = draftIn(text, scene)
  if (draft) return draft
  const said = plain(plain(text).replace(/(?:,? (?:please|for me|thanks|thank you|now))+$/, ''))
  const chapter = (of: string) => chapterIn(of, scene)
  const act = (action: ChatAction): PlainRequest => ({ actions: [action] })

  // The whole book, before "read … for …" is taken for a chapter.
  const asked = said.replace(/\?+$/, '')
  const whole = READ_BOOK.map((re) => re.exec(asked)).find(Boolean)
  if (whole) return act({ action: 'read_book', ...(whole[1] && { fresh: true }) })
  if (FINDINGS.test(asked) && scene.project.bookRead?.readAt) return { ask: 'findings' }
  if (HIDDEN.test(asked) && isSampleStory(scene.project)) return { ask: 'answers' }
  let m: RegExpExecArray | null

  // The day's writing, before "sum up …" is taken for a chapter.
  if (/^(?:(?:sum|wrap) up (?:today|today's writing|what i wrote today|this session|my session|this sitting)|what did i write today)$/.test(said)) return act({ action: 'wrap_up' })

  m = /^(?:write|draft|make|create|build|put together)(?: me)? (?:an?|the|my) (?:(one[- ]page|short|long|longer|full) )?(synopsis|blurb)(?: (?:of|for) (?:the|this|my) (?:whole )?(?:book|novel|story))?$/.exec(said)
  if (m) {
    const kind: SynopsisKind = m[2] === 'blurb' ? 'blurb' : /^(?:long|full)/.test(m[1] ?? '') ? 'long' : 'page'
    return act({ action: 'synopsis', kind })
  }

  m = /^(?:summari[sz]e|sum up|(?:write|give|make)(?: me)? (?:an? )?(?:short |quick |brief )?(?:summary|synopsis) (?:of|for)) (.+)$/.exec(said)
  if (m) {
    const found = chapter(m[1])
    return found && act({ action: 'summarize', ...(found.chapter && { chapter: found.chapter }) })
  }

  m = /^proof ?read(?: (.+))?$/.exec(said) ?? /^check (.+) for (?:typos|mistakes|errors|spelling|grammar|spelling and grammar)(?: mistakes| errors)?$/.exec(said)
  if (m) {
    const scope = hereOrSelection(m[1] ?? 'this', scene) ?? (!m[1] || m[1] === 'this' ? 'chapter' : null)
    const other = scope ? null : chapter(m[1])?.chapter
    return scope ? act({ action: 'proofread', scope }) : other ? act({ action: 'proofread', scope: 'chapter', chapter: other }) : null
  }

  if (/^(?:read|listen to)(?: (?:this|this chapter|the chapter|my chapter|the selection|this passage|from here))? ?(?:aloud|out loud|(?:back )?to me)$/.test(said)) return act({ action: 'read_aloud' })

  m =
    /^read (?:through )?(.+?) and (?:leave|give|make)(?: me)? (?:some |your )?(?:notes|comments)(?: (?:on|about|for|looking for) (.+))?$/.exec(said) ??
    /^(?:leave|give)(?: me)? (?:some |your )?(?:notes|comments) (?:on|in) (.+?)(?: (?:about|for|looking for) (.+))?$/.exec(said) ??
    /^read (?:through )?(.+?) (?:for|looking for) (.+)$/.exec(said) ??
    /^read through (.+)$/.exec(said)
  if (m) {
    const found = chapter(m[1])
    return found && act({ action: 'read_through', ...(found.chapter && { chapter: found.chapter }), ...(m[2] && { focus: m[2] }) })
  }

  m = /^(?:open|go to|take me to|jump to) (.+)$/.exec(said)
  if (m && m[1] !== 'this') {
    const found = chapter(m[1])
    return found?.chapter ? act({ action: 'open_chapter', title: found.chapter }) : null
  }

  if (/^(?:continue|carry on|keep writing) from here$/.test(said)) return { ask: 'continueHere' }
  if (/^(?:(?:continue|carry on with|keep writing) (?:this|the|my) (?:chapter|scene|story)|write the next (?:bit|part|paragraph|few paragraphs))$/.test(said)) return { ask: 'continue' }

  m = /^(?:critique|(?:give me )?(?:some |your )?(?:feedback|thoughts) on|what do you think (?:of|about)) (.+)$/.exec(said)
  if (m) return hereOrSelection(m[1], scene) ? { ask: 'feedback' } : null

  if (/^(?:go|look back) over the rehearsal$/.test(said)) return { ask: 'rehearsal' }
  if (/^brainstorm(?: (?:with me|(?:some )?ideas|this chapter|(?:some )?ideas for this chapter|what happens next|where this (?:chapter )?could go(?: next)?))?$/.test(said)) return { ask: 'brainstorm' }
  return null
}

/** One line of Help: what to say, and what comes of it. */
export interface HelpLine {
  say: string
  does: string
}

/** Help, in groups. */
export interface HelpGroup {
  title: string
  lines: HelpLine[]
}

/** Everything she can be asked in so many words, with names from the book where it has them. */
export function helpGroups({ project, memory }: Pick<RequestScene, 'project' | 'memory'>): HelpGroup[] {
  const names = Object.values(project.codex).filter((e) => e.kind === 'character' && e.name.trim()).map((e) => e.name)
  const apart = names.flatMap((a, i) => names.slice(i + 1).map((b) => [a, b])).find(([a, b]) => {
    const [x, y] = [findEntry(project, a)!.id, findEntry(project, b)!.id]
    return x !== y && linksBetween(project, x, y).length === 0
  })
  const newName = ['Wren', 'Tobias', 'Isolde'].find((n) => !findEntry(project, n)) ?? 'Wren'
  return [
    ...(isSampleStory(project)
      ? [
          {
            title: 'Try your model on the sample story',
            lines: [
              { say: 'Read the whole book', does: 'Five mistakes are hidden in the story' },
              { say: 'Proofread chapter 7', does: 'Five more are in the wording' },
              { say: ASK_ANSWERS, does: 'The answers, and which have been found' },
            ],
          },
        ]
      : []),
    {
      title: 'Reads your chapter, with your model',
      lines: [
        { say: 'Summarize this chapter', does: 'Two to four sentences, to keep as its synopsis if you like' },
        { say: 'Critique this chapter', does: 'Feedback on it, or on what you’ve selected' },
        { say: 'Proofread this chapter', does: 'Spelling and grammar, one fix at a time to accept' },
        { say: 'Read this chapter for pacing', does: 'Notes in the margin about whatever you name' },
        { say: 'Read the whole book for plot holes', does: 'Contradictions and dropped threads too, while you go on writing. “What did you find?” shows them again' },
        { say: 'Draft this scene', does: 'A first draft from its summary. Say more after a colon: “Draft this scene: …”' },
        { say: 'Continue this chapter', does: 'A paragraph or two as a draft, from where it stops or “from here”' },
        { say: 'Brainstorm', does: 'Three ways the chapter could go' },
        ...(names.length ? [{ say: `Talk to ${names[0]}`, does: 'A rehearsal: they answer in their own voice. Nothing said changes the book' }] : []),
        ...(names.length > 1 ? [{ say: `Rehearse ${names[0]} and ${names[1]}`, does: 'The two in a scene, with you directing. Set it after a colon' }] : []),
        { say: 'Sum up today', does: 'What you wrote here today, in a few lines' },
      ],
    },
    {
      title: 'Works in your book, no model needed',
      lines: [
        { say: 'Open chapter 1', does: 'By number or title, or “the next chapter”' },
        { say: `Add ${newName} as a character`, does: 'Or a place, item, faction or lore entry' },
        ...(apart ? [{ say: `Link ${apart[0]} and ${apart[1]}`, does: 'A line between two cards on the story map' }] : []),
        { say: 'Add a note: check the moon phase', does: 'A note on the story map' },
        { say: 'Add an idea: the map is wrong', does: 'A card on the ideas board' },
        ...(memory ? [{ say: 'Remember that the tide is always late', does: 'Kept for every conversation' }] : []),
        { say: 'Read this to me', does: 'The chapter or your selection, aloud' },
        { say: 'Write a blurb', does: 'The synopsis window. “Write a synopsis” works too' },
      ],
    },
  ]
}
