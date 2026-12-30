// @vitest-environment happy-dom
import { Editor, type JSONContent } from '@tiptap/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.hoisted(() => {
  globalThis.fetch = (() => Promise.reject(new TypeError('Failed to fetch'))) as typeof fetch
})
const model = vi.hoisted(() => ({ asked: [] as string[], answer: (() => '[]') as (asked: string) => string }))
vi.mock('@/features/ai/providers', async (original) => ({
  ...(await original<typeof import('@/features/ai/providers')>()),
  createProvider: () => ({
    async *streamChat({ messages, signal }: { messages: { content: string }[]; signal?: AbortSignal }) {
      const asked = messages.map((m) => m.content).join('\n')
      model.asked.push(asked)
      await Promise.resolve()
      signal?.throwIfAborted()
      yield model.answer(asked)
    },
  }),
}))

import type { BookRead, Project, ReadNote } from '@/domain/types'
import { useAiStore } from '@/features/ai/aiStore'
import { answerPlainly } from '@/features/ai/askRequest'
import { planAction } from '@/features/ai/chatActions'
import { plainRequest } from '@/features/ai/requests'
import { collectComments } from '@/features/comments/comments'
import { editorBridge } from '@/features/editor/editorBridge'
import { manuscriptSchema } from '@/features/editor/schema'
import { keepLive } from '@/features/project/history'
import { projectRepository } from '@/features/project/repository'
import { useProjectStore } from '@/features/project/projectStore'
import { smallStory } from '@/testing/smallStory'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { allNotes, chapterText, groupPairs, holds, keepNotes, mergeFindings, noteGroups, openFindings, openQuestions, parseCompared, parseReadNotes, textHash, toRead } from './bookRead'
import { dismissFinding, noteFinding, restoreFindings, useBookReadStore } from './bookReadStore'

const para = (text: string): JSONContent => ({ type: 'paragraph', content: [{ type: 'text', text }] })
const prose = ['The lantern burned blue. Mira swore she would find her brother.', 'Voss crossed the river on the only bridge, then burned it.', 'The lantern burned red, as it always had. Mira was sixty.']
function book(): Project {
  const p = structuredClone(smallStory('The Ember Lantern', 'Ana'))
  p.chapterOrder.forEach((id, i) => (p.chapters[id].content = { type: 'doc', content: [para(prose[i])] }))
  return p
}
const note = (kind: ReadNote['kind'], text: string, quote = ''): ReadNote => ({ kind, note: text, quote })
const withNotes = (p: Project, notes: ReadNote[][]): BookRead => ({ notes: Object.fromEntries(p.chapterOrder.map((id, i) => [id, { hash: 'x', notes: notes[i] ?? [] }])), findings: [] })

describe('notes on a chapter', () => {
  const p = book()
  const codex = Object.values(p.codex)
  it('keep only words that are there, as they stand', () => {
    const reply = '```json\n[{"kind":"fact","note":"The lantern burns blue.","quote":"the lantern burned BLUE"},{"kind":"open","note":"Her brother is missing.","quote":"made up words"},{"kind":"card","entry":"the thief","note":"She is sixty here.","quote":"swore she would"},{"kind":"card","entry":"Nobody","note":"x","quote":"swore"},{"note":""}]\n```'
    expect(parseReadNotes(reply, prose[0], codex)).toEqual([
      { kind: 'fact', note: 'The lantern burns blue.', quote: 'The lantern burned blue' },
      { kind: 'open', note: 'Her brother is missing.', quote: '' },
      { kind: 'card', note: 'She is sixty here.', quote: 'swore she would', entryId: 'cx_mira' },
    ])
    expect(() => parseReadNotes('Lovely chapter!', prose[0], codex)).toThrow()
  })
  it('are cut evenly across a long chapter’s pieces', () => {
    const kept = keepNotes([Array.from({ length: 20 }, (_, i) => note('fact', `a${i}`)), Array.from({ length: 20 }, (_, i) => note('fact', `b${i}`))])
    expect(kept).toHaveLength(24)
    expect(kept[12].note).toBe('b0')
  })
  it('are only taken again when the chapter changed', () => {
    const read = { ...book() }
    read.bookRead = { notes: { [read.chapterOrder[0]]: { hash: textHash(prose[0]), notes: [] } }, findings: [] }
    expect(toRead(read).changed).toEqual(read.chapterOrder.slice(1))
    expect(toRead(read, true).changed).toHaveLength(3)
  })
})

describe('comparing', () => {
  const p = book()
  const notes = allNotes(p, withNotes(p, [[note('fact', 'Blue.', 'burned blue'), note('open', 'Where is he?')], [note('open', 'Who paid?')], [note('fact', 'Red.', 'burned red'), note('open', 'What now?')]]))
  it('points at notes by id', () => {
    const [found] = parseCompared('[{"kind":"contradiction","ids":["1a","3A"],"note":"Blue, then red."},{"ids":["1a"],"note":"alone"},{"ids":["9z","1a"],"note":"no such"}]', notes)
    expect(found).toMatchObject({ kind: 'contradiction', note: 'Blue, then red.', places: [{ chapterId: p.chapterOrder[0], quote: 'burned blue' }, { chapterId: p.chapterOrder[2], quote: 'burned red' }] })
    expect(parseCompared('[{"ids":["1a"],"note":"alone"}]', notes)).toEqual([])
  })
  it('follows every question but the last chapter’s', () => {
    expect(openQuestions(p, notes, 8192).map((n) => n.id)).toEqual(['1b', '2a'])
  })
  it('sets every group beside every other, and trims a long book for a small model', () => {
    expect(groupPairs(['a', 'b', 'c'])).toEqual(['a\n\nb', 'a\n\nc', 'b\n\nc'])
    const long = book()
    long.chapterOrder = Array.from({ length: 80 }, (_, i) => `c${i}`)
    long.chapters = Object.fromEntries(long.chapterOrder.map((id) => [id, { ...Object.values(book().chapters)[0], id }]))
    const many = allNotes(long, withNotes(long, long.chapterOrder.map(() => Array.from({ length: 10 }, (_, i) => note(i % 2 ? 'event' : 'fact', 'Something about someone that goes on for a while.')))))
    const small = noteGroups(long, many, 4096)
    expect(small.trimmed).toBe(true)
    expect(small.groups.length).toBeLessThanOrEqual(7)
    expect(Math.max(...small.groups.map((g) => g.length))).toBeLessThanOrEqual(4096)
    expect(small.groups.join('\n')).toContain('Chapter 80,')
    expect(noteGroups(long, many, 128_000).trimmed).toBe(false)
  })
  it('drops what a check says is wrong, and only that', () => {
    expect(holds('{"why": "It changed.", "real": false}')).toBe(false)
    expect(holds('{"why": "Both can\'t be.", "real": true}')).toBe(true)
    expect(holds('Hmm.')).toBe(true)
  })
  it('remembers what was set aside', () => {
    const f = { id: '1', kind: 'contradiction' as const, note: 'Old words.', places: [{ chapterId: 'a', quote: 'q' }], status: 'dismissed' as const }
    expect(mergeFindings([{ ...f, id: '2', note: 'New words.', status: undefined }], [f])).toMatchObject([{ id: '2', status: 'dismissed' }])
    expect(mergeFindings([], [f])).toEqual([f])
  })
})

describe('asking for it', () => {
  const p = book()
  const read = (m: string, project = p) => {
    const r = plainRequest(m, { project, openChapter: p.chapterOrder[0], selection: '', companion: 'Lunaris', memory: false })
    return r && 'actions' in r ? r.actions[0] : r
  }
  it('is understood in so many words', () => {
    for (const m of ['Read the whole book', 'Lunaris, could you check my novel for plot holes?', 'Read through the book for contradictions and dropped threads', 'Find plot holes', 'Are there any loose ends in my story?', 'Check the book again', 'Look for continuity errors in the whole book']) expect(read(m), m).toEqual({ action: 'read_book' })
    expect(read('Read the whole book from scratch')).toEqual({ action: 'read_book', fresh: true })
    expect(read('Read this chapter for pacing')).toMatchObject({ action: 'read_through' })
    for (const m of ['Read the book for pacing', 'What did you find?', 'Find plot holes in chapter 2']) expect(read(m), m).toBeNull()
    expect(read('What did you find?', { ...p, bookRead: { notes: {}, findings: [], readAt: 'x' } })).toEqual({ ask: 'findings' })
  })
  it('says how much there is to read', () => {
    const plan = planAction(p, { action: 'read_book' })
    expect(plan.ok && plan.detail).toContain('3 chapters')
  })
})

describe('reading the book', () => {
  let editor: Editor | undefined
  const store = () => useBookReadStore.getState()
  const project = () => useProjectStore.getState().project
  const last = () => useAiStore.getState().turns.at(-1)
  /** A model that notes the lantern's color, and finds it out. */
  const reader = (asked: string) => {
    if (asked.includes('Write down what a later chapter')) {
      if (asked.includes('burned blue')) return '[{"kind":"fact","note":"The lantern burns blue.","quote":"The lantern burned blue"},{"kind":"open","note":"Will Mira find her brother?","quote":"find her brother"},{"kind":"open","note":"Who made it?"}]'
      if (asked.includes('burned red')) return '[{"kind":"fact","note":"The lantern always burned red.","quote":"burned red, as it always had"},{"kind":"card","entry":"Mira","note":"She is young on her card.","quote":"Mira was sixty"}]'
      return '[{"kind":"event","note":"The only bridge burns.","quote":"only bridge"}]'
    }
    if (asked.includes('cannot both be true')) return '[{"kind":"contradiction","ids":["1a","3a"],"note":"The lantern is blue, then always red."},{"kind":"hole","ids":["2a"],"note":"Nobody could cross."}]'
    if (asked.includes('follow the threads')) return '["1c"]'
    if (asked.includes('forgotten')) return '[{"id":"1b","note":"Her brother is never mentioned again."}]'
    return asked.includes('Nobody could cross') ? '{"why":"He crossed first.","real":false}' : '{"why":"Yes.","real":true}'
  }

  beforeEach(async () => {
    localStorage.clear()
    model.asked = []
    model.answer = reader
    useAiStore.setState({ turns: [], busy: false })
    useBookReadStore.setState({ status: 'idle' })
    const p = book()
    await useProjectStore.getState().createProject(p, 'localStorage')
    useWorkspaceStore.setState({ view: 'write', activeChapterId: p.chapterOrder[2], selection: '', aiPanelOpen: true })
    editor = new Editor({ extensions: manuscriptSchema, content: p.chapters[p.chapterOrder[2]].content })
    editorBridge.register(editor)
  })
  afterEach(() => editor?.destroy())

  it('finds, checks and tells, and changes no words', async () => {
    const before = project().chapterOrder.map((id) => chapterText(project(), id))
    await store().run()
    expect(store().status).toBe('idle')
    expect(openFindings(project()).map((f) => [f.kind, f.places.map((p) => p.quote)])).toEqual([
      ['contradiction', ['The lantern burned blue', 'burned red, as it always had']],
      ['card', ['Mira was sixty']],
      ['thread', ['find her brother']],
    ])
    expect(last()).toMatchObject({ bookRead: true, local: true, content: expect.stringContaining('3 things to look at') })
    expect(store().progress.done).toBe(store().progress.total)
    expect(project().chapterOrder.map((id) => chapterText(project(), id))).toEqual(before)
    expect(useProjectStore.getState().history.past).toHaveLength(0)
    // The check sees the passage and the card.
    expect(model.asked.some((a) => a.includes('Mira was sixty') && a.includes('courier-turned-thief') && a.includes('"real"'))).toBe(true)
  })

  it('sets each piece beside its cards in a request of its own, and lets no made-up excuse through', async () => {
    await store().run()
    const against = model.asked.filter((a) => a.includes("against its author's own notes"))
    expect(against).toHaveLength(3)
    expect(against[0]).toContain("The author's notes:")
    expect(model.asked.filter((a) => a.includes('Write down what')).some((a) => a.includes("The author's notes:"))).toBe(false)
    expect(model.asked.find((a) => a.includes('"real"'))).toContain("Don't invent an explanation")
  })

  it('reads only what changed the next time, and leaves out what was set aside', async () => {
    await store().run()
    dismissFinding(openFindings(project())[0].id)
    model.asked = []
    await store().run()
    expect(model.asked.filter((a) => a.includes('Write down what'))).toHaveLength(0)
    expect(openFindings(project()).map((f) => f.kind)).toEqual(['card', 'thread'])
    restoreFindings(project())
    expect(openFindings(project())).toHaveLength(3)
    answerPlainly('What did you find?')
    expect(last()).toMatchObject({ bookRead: true })
  })

  it('is saved with the book, and undo leaves it alone', async () => {
    await store().run()
    const read = project().bookRead
    await projectRepository.save(project(), 'localStorage')
    expect((await projectRepository.openFolder('localStorage'))?.project.bookRead).toEqual(read)
    expect(keepLive(book(), project()).bookRead).toBe(read)
  })

  it('stops, keeping the chapters it read', async () => {
    model.answer = (asked) => {
      if (asked.includes('only bridge')) store().stop()
      return reader(asked)
    }
    await store().run()
    expect(store().status).toBe('stopped')
    expect(toRead(project()).changed).toHaveLength(2)
    expect(useAiStore.getState().turns).toHaveLength(0)
  })

  it('goes on past a garbled reply, says so, and reads that chapter again next time', async () => {
    model.answer = (asked) => (asked.includes('Write down what') && asked.includes('only bridge') ? 'I liked it!' : reader(asked))
    await store().run()
    expect(last()!.content).toContain('“Ashfall”')
    expect(toRead(project()).changed).toEqual([project().chapterOrder[1]])
  })

  it('leaves a find in the margin where it was noticed', async () => {
    await store().run()
    expect(await noteFinding(openFindings(project())[0])).toBe(true)
    expect(collectComments(editor!.state.doc)).toMatchObject([{ text: 'The lantern is blue, then always red.' }])
    expect(openFindings(project())[0].status).toBe('noted')
  })
})
