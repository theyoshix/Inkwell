// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.hoisted(() => {
  globalThis.fetch = (() => Promise.reject(new TypeError('Failed to fetch'))) as typeof fetch
})
type Round = { say?: string; calls?: { name: string; args: object; unreadable?: true }[]; cut?: boolean; fail?: string }
const model = vi.hoisted(() => ({ rounds: [] as Round[], asked: [] as { messages: { role: string; content: string }[]; tools?: { name: string }[] }[] }))
vi.mock('./providers', async (original) => ({
  ...(await original<typeof import('./providers')>()),
  createProvider: () => ({
    async *streamChat(req: { messages: { role: string; content: string }[]; tools?: { name: string }[]; onToolCall?: (c: object) => void; onEnd?: (e: object) => void }) {
      model.asked.push({ messages: structuredClone(req.messages), tools: req.tools })
      const round = model.rounds.shift() ?? { say: 'A reply.' }
      if (round.fail) throw new Error(round.fail)
      if (round.say) yield round.say
      round.calls?.forEach((c, i) => req.onToolCall?.({ id: `c${i}`, ...c }))
      req.onEnd?.({ cut: !!round.cut })
    },
  }),
}))

import { useProjectStore } from '@/features/project/projectStore'
import { createProjectFromTemplate } from '@/features/project/templates'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { docToText } from '@/lib/text/words'
import { usePrefsStore } from '@/ui/prefs/prefsStore'
import { useAiStore } from './aiStore'
import { answerPlainly } from './askRequest'
import { chatTools, inParts, writtenCalls } from './chatTools'
import { pairParagraphs } from './edits'
import { findEntry } from './chatActions'
import { undoGroup } from './runActions'

const project = createProjectFromTemplate('sample', 'The Ember Lantern', 'Ana')
const opened = project.chapterOrder[1]
const line = docToText(project.chapters[opened].content).split('\n').find((l) => l.length > 40)!
const book = () => useProjectStore.getState().project
const reply = () => useAiStore.getState().turns.at(-1)!
const ask = async (message: string, rounds: Round[], opts = {}) => {
  model.rounds = rounds
  await useAiStore.getState().send(message, opts)
}
/** What the model was told came of its calls, in the request after them. */
const told = (request: number) => model.asked[request].messages.filter((m) => m.role === 'tool').map((m) => m.content)

beforeEach(async () => {
  localStorage.clear()
  model.asked = []
  model.rounds = []
  useAiStore.setState({ turns: [], busy: false })
  useAiStore.getState().setProvider({ model: crypto.randomUUID() })
  await useProjectStore.getState().createProject(structuredClone(project), 'localStorage')
  useWorkspaceStore.setState({ view: 'write', activeChapterId: opened, selection: '', aiPanelOpen: true })
})

describe('tools in the chat', () => {
  it('does what was asked at once, tells the model, and lets it go on', async () => {
    await ask('Add Wren and link them to Mira', [
      { say: 'Adding Wren.', calls: [{ name: 'add_entry', args: { name: 'Wren', kind: 'character' } }] },
      { calls: [{ name: 'link', args: { from: 'Wren', to: 'Nobody' } }] },
      { say: 'Wren is in, but there is no Nobody.' },
    ])
    expect(findEntry(book(), 'Wren')).toBeTruthy()
    expect(told(1)).toEqual(['Done.'])
    expect(told(2)[1]).toMatch(/Not done: There's no “Nobody”/)
    expect(reply().content).toBe('Adding Wren.\n\nWren is in, but there is no Nobody.')
    expect(reply().actions?.map((a) => a.status)).toEqual(['done', 'failed'])
    expect(undoGroup(reply().actions![0].group!)).toBe(true)
    expect(findEntry(book(), 'Wren')).toBeUndefined()
  })

  it('reads a chapter, and marks changes without touching the text', async () => {
    const before = docToText(book().chapters[opened].content)
    await ask('Tighten it', [
      { calls: [{ name: 'read_chapter', args: {} }] },
      { calls: [{ name: 'edit_text', args: { edits: [{ quote: line.slice(0, 20), replacement: 'Shorter' }, { quote: 'words nobody wrote', replacement: 'x' }] } }] },
      { say: 'Tightened.' },
    ])
    expect(told(1)[0]).toContain(line)
    expect(told(2)[1]).toMatch(/marked in the chapter.*Not found.*words nobody wrote/)
    expect(reply()).toMatchObject({ chapterId: opened, edits: [{ quote: line.slice(0, 20), replacement: 'Shorter' }] })
    expect(docToText(book().chapters[opened].content)).toBe(before)
  })

  it('says so when a call can’t be read, and stops one that repeats itself', async () => {
    const again = { calls: [{ name: 'add_note', args: { text: 'Tide tables' } }] }
    await ask('Note the tide tables', [{ calls: [{ name: 'add_note', args: {}, unreadable: true }] }, again, again, { say: 'Noted.' }])
    expect(told(1)[0]).toMatch(/weren’t valid JSON/)
    expect(told(3).slice(1)).toEqual(['Done.', expect.stringMatching(/already/)])
    expect(Object.values(book().notes ?? {}).filter((n) => n.text === 'Tide tables')).toHaveLength(1)
  })

  it('keeps what she’s doing off a finished reply', async () => {
    await ask('Note it', [{ calls: [{ name: 'add_note', args: { text: 'x' } }] }, { say: 'Noted.' }])
    expect([reply().doing, reply().thinking]).toEqual([undefined, undefined])
  })

  it('ends when a model never stops calling', async () => {
    await ask('Go', Array.from({ length: 30 }, (_, i) => ({ calls: [{ name: 'look_up', args: { name: `x${i}` } }] })))
    expect(model.asked).toHaveLength(8)
    expect(useAiStore.getState().busy).toBe(false)
  })

  it('starts long work after the reply, and leaves the whole book to the writer', async () => {
    await ask('Summarize this, then read the book', [{ calls: [{ name: 'summarize', args: {} }, { name: 'read_book', args: {} }] }, { say: 'Starting.' }, { say: 'Voss goes east.' }])
    await vi.waitFor(() => expect(reply().content).toBe('Voss goes east.'))
    await vi.waitFor(() => expect(useAiStore.getState().busy).toBe(false))
    expect(useAiStore.getState().turns[1].actions?.map((a) => a.status)).toEqual(['done', undefined])
  })

  it('remembers nothing of its own accord until the writer says so', async () => {
    usePrefsStore.getState().set({ companionMemory: true })
    await ask('I always spell it grey', [{ calls: [{ name: 'remember', args: { text: 'Spells it grey', about: 'you' } }] }, { say: 'Shall I remember that?' }])
    expect(reply().actions?.map((a) => a.status)).toEqual([undefined])
    expect(told(1)[0]).toMatch(/isn’t done until/)
    usePrefsStore.getState().set({ companionMemory: false })
  })

  it('falls back to a block of text where tools are turned down, and remembers', async () => {
    await ask('Add Wren', [{ fail: '400 Bad Request: this model does not support tools' }, { say: 'Sure.\n```actions\n[{"action": "add_entry", "name": "Wren", "kind": "character"}]\n```' }])
    expect(findEntry(book(), 'Wren')).toBeTruthy()
    expect(reply().actions?.[0].status).toBe('done')
    await ask('And?', [{ say: 'Yes.' }])
    expect(model.asked.map((a) => !!a.tools)).toEqual([true, false, false])
  })

  it('says when the model had no room to finish, or said nothing', async () => {
    await ask('Talk', [{ say: 'The rain', cut: true }])
    expect(reply()).toMatchObject({ content: 'The rain', cut: true })
    await ask('Talk', [{}])
    expect(reply().content).toMatch(/nothing at all/)
  })

  it('goes by the size the model is loaded with now', async () => {
    useAiStore.setState({ contextWindow: { tokens: 8192, source: 'detected' } })
    const offline = globalThis.fetch
    globalThis.fetch = (async (url: string) => new Response(JSON.stringify(String(url).includes('/api/v0/models/') ? { state: 'loaded', loaded_context_length: 65536 } : {}))) as typeof fetch
    await ask('Hello', []).finally(() => (globalThis.fetch = offline))
    expect(reply().usage?.window).toBe(65536)
    // The server doesn't say: what was known stands.
    await ask('Hello', [])
    expect(reply().usage?.window).toBe(65536)
  })

  it('sends the chapter along when the message is about it', async () => {
    await ask('What should I tighten in this chapter?', [])
    expect(model.asked[0].messages[0].content).toContain(line)
    await ask('Who is Voss?', [])
    expect(model.asked[1].messages[0].content).not.toContain(line)
  })
})

describe('prose for the chapter', () => {
  it('“continue” is offered at the end, never in place of anything', async () => {
    model.rounds = [{ say: 'The ash fell.\n\nVoss waited.' }]
    expect(answerPlainly('Continue this chapter')).toBe(true)
    await vi.waitFor(() => expect(useAiStore.getState().busy).toBe(false))
    expect(reply()).toMatchObject({ prose: true, chapterId: opened, edits: [{ add: true, quote: '', replacement: 'The ash fell.\n\nVoss waited.' }] })
  })

  it('a rewrite comes back as changes, paragraph by paragraph', async () => {
    await ask('Rephrase', [{ say: 'Eins.\n\nTwo.' }], { proseOnly: true, place: { replaces: 'One.\n\nTwo.' } })
    expect(reply().edits).toMatchObject([{ quote: 'One.', replacement: 'Eins.' }])
    expect(pairParagraphs('a\nb', 'a\n\nc\n\nd')).toEqual([{ quote: 'b', replacement: 'c\n\nd', note: '' }])
    expect(pairParagraphs('a\nb', 'c')).toMatchObject([{ quote: 'a', replacement: 'c' }, { quote: 'b', replacement: '' }])
  })
})

describe('plain requests', () => {
  it('are done straight away, with an undo', () => {
    expect(answerPlainly('Open chapter 1')).toBe(true)
    expect(useWorkspaceStore.getState().activeChapterId).toBe(project.chapterOrder[0])
    expect(reply().actions?.[0].status).toBe('done')
    answerPlainly('Open chapter 40')
    expect(reply()).toMatchObject({ content: 'I couldn’t do that.', actions: [{ status: 'failed' }] })
    expect(model.asked).toEqual([])
  })
})

describe('writtenCalls', () => {
  const tools = chatTools(false)
  it('finds calls a model wrote out, and only those', () => {
    expect(writtenCalls('Sure. <tool_call>{"name": "add_note", "arguments": {"text": "x"}}</tool_call>', tools)).toMatchObject({ text: 'Sure.', calls: [{ name: 'add_note', args: { text: 'x' } }] })
    expect(writtenCalls('```json\n{"name": "add_note", "parameters": {"text": "x"}}\n```', tools).calls).toHaveLength(1)
    expect(writtenCalls('{"name": "Mira"}', tools)).toEqual({ calls: [], text: '{"name": "Mira"}' })
    expect(writtenCalls('Just talk.', tools).calls).toEqual([])
  })
})

it('inParts breaks a long chapter between paragraphs', () => {
  expect(inParts('aaaa\nbbbb\ncc', 8)).toEqual(['aaaa\nbbbb', 'cc'])
})
