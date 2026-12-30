// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.hoisted(() => {
  globalThis.fetch = (() => Promise.reject(new TypeError('Failed to fetch'))) as typeof fetch
})
type Asked = { messages: { role: string; content: string }[]; think?: boolean }
const model = vi.hoisted(() => ({ asked: [] as Asked[], note: '- Mira keeps the lantern' as string | Error }))
vi.mock('./providers', async (original) => ({
  ...(await original<typeof import('./providers')>()),
  createProvider: () => ({
    async *streamChat(req: Asked) {
      model.asked.push({ messages: structuredClone(req.messages), think: req.think })
      if (!req.messages[0].content.startsWith('You keep a short note')) yield 'A reply.'
      else if (model.note instanceof Error) throw model.note
      else yield model.note
    },
  }),
}))

import { useAiStore, type ConversationTurn } from './aiStore'
import { chatRoom, cleanNote, NOTE_MAX_CHARS, noteMessages, notePieces, sinceNote, toFold, withNote } from './chatNote'

/** An exchange of about `tokens` tokens. */
const exchange = (n: number, tokens: number): ConversationTurn[] => [
  { id: `u${n}`, role: 'user', content: `question ${n} ${'x'.repeat(tokens * 2)}` },
  { id: `a${n}`, role: 'assistant', content: `answer ${n} ${'y'.repeat(tokens * 2)}` },
]
const chat = (count: number, tokens: number) => Array.from({ length: count }, (_, i) => exchange(i, tokens)).flat()
const ids = (turns: ConversationTurn[]) => turns.map((t) => t.id)

describe('what to fold', () => {
  it('nothing while it all fits, nor when there is hardly any room', () => {
    expect(toFold(chat(5, 100), 2000)).toEqual([])
    expect(toFold(chat(50, 100), 500)).toEqual([])
  })

  it('the oldest, leaving half the room to what stays, which opens with the writer', () => {
    const turns = chat(20, 200)
    const fold = toFold(turns, 2000)
    expect(ids(fold)).toEqual(ids(turns.slice(0, fold.length)))
    expect(turns[fold.length].role).toBe('user')
    expect(turns.length - fold.length).toBeGreaterThanOrEqual(6)
    expect(toFold(withNote(turns, fold.at(-1)!.id, 'n'), 2000)).toEqual([])
  })

  it('never the last exchange, however long', () => {
    expect(ids(toFold([...exchange(0, 100), ...exchange(1, 9000)], 2000))).toEqual(['u0', 'a0'])
    expect(toFold(exchange(0, 9000), 2000)).toEqual([])
  })

  it('goes on from the last note, past errors and local lines', () => {
    const turns: ConversationTurn[] = [...exchange(0, 10), ...exchange(1, 10), { id: 'e', role: 'assistant', content: 'no', error: true }, { id: 'l', role: 'user', content: 'help', local: true }]
    const noted = withNote(withNote(turns, 'u0', 'old'), 'a0', 'new')
    expect(noted.filter((t) => t.note !== undefined).map((t) => t.id)).toEqual(['a0'])
    expect(sinceNote(noted)).toEqual({ note: 'new', recent: turns.slice(2, 4) })
  })

  it('gives the chat half the window at most, and never a huge share', () => {
    expect(chatRoom(8192, 2800)).toBe(8192 - 2048 - 2800)
    expect(chatRoom(65536, 3000)).toBe(32768)
    expect(chatRoom(200000, 3000)).toBe(32768)
  })
})

describe('writing the note', () => {
  it('reads long talk in pieces, the latest ones, and drafts only in short', () => {
    expect(notePieces(chat(4, 100), 8192)).toHaveLength(1)
    const many = notePieces(chat(200, 400), 4096)
    expect(many).toHaveLength(4)
    expect(many.at(-1)).toContain('answer 199')
    const [draft] = notePieces([{ id: 'd', role: 'assistant', content: 'z'.repeat(5000), prose: true }], 8192)
    expect(draft.length).toBeLessThan(400)
  })

  it('keeps the note to its length, at a whole line', () => {
    const note = cleanNote(`\`\`\`\n${Array.from({ length: 100 }, (_, i) => `- line ${i} ${'x'.repeat(30)}`).join('\n')}\n\`\`\``)
    expect(note.length).toBeLessThanOrEqual(NOTE_MAX_CHARS)
    expect(note.startsWith('- line 0')).toBe(true)
    expect(note.split('\n').at(-1)).toMatch(/x{30}$/)
    expect(noteMessages('- old', 'WRITER: hi')[1].content).toContain('- old')
  })
})

describe('a long conversation', () => {
  const sent = () => model.asked.at(-1)!.messages
  beforeEach(() => {
    model.asked = []
    model.note = '- Mira keeps the lantern'
    useAiStore.getState().setProvider({ contextWindow: 8192 })
    useAiStore.setState({ turns: [], busy: false, contextWindow: { tokens: 8192, source: 'set' } })
  })

  it('goes along whole while it fits', async () => {
    useAiStore.setState({ turns: chat(10, 50) })
    await useAiStore.getState().send('And now?')
    expect(model.asked).toHaveLength(1)
    expect(sent()).toHaveLength(22)
  })

  it('is folded once it no longer does, and the note goes with it from then on', async () => {
    useAiStore.setState({ turns: chat(20, 220) })
    await useAiStore.getState().send('And now?')
    expect(model.asked).toHaveLength(2)
    expect(model.asked[0].think).toBe(false)
    expect(sent()[0].content).toContain('- Mira keeps the lantern')
    expect(sent()[1].content).not.toContain('question 0 ')
    expect(sent().at(-1)!.content).toBe('And now?')
    const { turns } = useAiStore.getState()
    expect(turns.filter((t) => t.note)).toHaveLength(1)
    expect(turns.at(-1)).toMatchObject({ content: 'A reply.', usage: { dropped: 0 } })
    expect(turns.at(-1)!.doing).toBeUndefined()
    await useAiStore.getState().send('Go on')
    expect(model.asked).toHaveLength(3)
    expect(sent()[0].content).toContain('- Mira keeps the lantern')
  })

  it('stays with the book it was about', async () => {
    const other = withNote(chat(3, 50).map((t) => ({ ...t, bookId: 'other' })), 'a0', '- Theirs')
    useAiStore.setState({ turns: other })
    await useAiStore.getState().send('And now?')
    expect(sent()).toHaveLength(2)
    expect(sent()[0].content).not.toContain('- Theirs')
    const { turns } = useAiStore.getState()
    expect(withNote(turns, turns.at(-1)!.id, 'ours').filter((t) => t.note)).toHaveLength(2)
  })

  it('still answers when the note can’t be written', async () => {
    model.note = new Error('500 oops')
    useAiStore.setState({ turns: chat(20, 300) })
    await useAiStore.getState().send('And now?')
    expect(useAiStore.getState().turns.at(-1)).toMatchObject({ content: 'A reply.' })
    expect(useAiStore.getState().turns.at(-1)!.usage!.dropped).toBeGreaterThan(0)
    expect(useAiStore.getState().turns.some((t) => t.note)).toBe(false)
  })

  it('doesn’t hold up a request for prose', async () => {
    useAiStore.setState({ turns: withNote(chat(20, 300), 'a2', '- Past tense') })
    await useAiStore.getState().send('Write on', { proseOnly: true })
    expect(model.asked).toHaveLength(1)
    expect(sent()[0].content).toContain('- Past tense')
    expect(sent()).toHaveLength(8)
  })
})
