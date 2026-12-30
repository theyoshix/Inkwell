// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { calledPrompt, nameProblem, readSavedPrompts, type SavedPrompt } from './savedPrompts'

const sent: { role: string; content: string }[][] = []
let reply = 'Done.'
vi.mock('@/features/ai/providers', async (original) => ({
  ...(await original<typeof import('@/features/ai/providers')>()),
  createProvider: () => ({
    async *streamChat({ messages }: { messages: { role: string; content: string }[] }) {
      sent.push(messages)
      yield reply
    },
  }),
}))

const { useAiStore } = await import('@/features/ai/aiStore')
const { useProjectStore } = await import('@/features/project/projectStore')
const { useWorkspaceStore } = await import('@/features/project/workspaceStore')
const { useSavedPromptsStore } = await import('./savedPromptsStore')
const { runSavedPrompt } = await import('./runSavedPrompt')
// Loaded on the first message otherwise, which can outlast a wait on a busy computer.
await import('@/features/ai/runActions')

const punch: SavedPrompt = { id: 'a', name: 'Punch up', text: 'Sharpen the flattest lines.', on: 'selection' }
const harder: SavedPrompt = { id: 'b', name: 'Punch up harder', text: 'No mercy.', on: 'selection' }
const summary: SavedPrompt = { id: 'c', name: 'Sum it up', text: 'Summarize this chapter in three lines.', on: 'chapter' }
const all = [punch, harder, summary]

describe('calling a prompt', () => {
  const call = (m: string) => {
    const c = calledPrompt(m, all)
    return c && [c.prompt.id, c.extra]
  }

  it('takes its whole name, however it was typed or dictated', () => {
    for (const m of ['Punch up', 'punch up.', '  PUNCH   UP! ', '/punch up', '/ Punch up']) expect(call(m)).toEqual(['a', ''])
  })

  it('takes more after a colon, or after a slash and the longest name that fits', () => {
    expect(call('Punch up: only the ending')).toEqual(['a', 'only the ending'])
    expect(call('/punch up only the ending')).toEqual(['a', 'only the ending'])
    expect(call('/punch up harder please')).toEqual(['b', 'please'])
  })

  it('leaves ordinary messages alone', () => {
    for (const m of ['Should I punch up this scene?', 'punch up the ending', 'Punch', '/nothing', '', 'Mira: who is she?']) expect(call(m)).toBeNull()
  })
})

describe('names', () => {
  it('have to be there, be new, and not be Inkwell’s own', () => {
    expect(nameProblem('Tighten', all)).toBeNull()
    expect(nameProblem('  ', all)).toBeTruthy()
    expect(nameProblem('punch UP.', all)).toMatch(/Another/)
    expect(nameProblem('Punch up', all, 'a')).toBeNull()
    expect(nameProblem('Help!', all)).toMatch(/Inkwell/)
    expect(nameProblem('What can you do?', all)).toMatch(/Inkwell/)
    expect(nameProblem('a: b', all)).toBeTruthy()
  })

  it('are read back with anything malformed left out', () => {
    expect(readSavedPrompts([punch, null, { id: 'x' }, { ...harder, name: 'punch up' }, { ...summary, on: 'moon', draft: 'yes' }])).toEqual([punch, { ...summary, on: 'none' }])
    expect(readSavedPrompts('nope')).toEqual([])
  })
})

describe('asking one', () => {
  const chapter = (text: string) => {
    const p = useProjectStore.getState().project
    const id = p.chapterOrder[0]
    useProjectStore.setState({ project: { ...p, chapters: { ...p.chapters, [id]: { ...p.chapters[id], title: 'The Lantern Road', content: { type: 'doc', content: text ? [{ type: 'paragraph', content: [{ type: 'text', text }] }] : [] } } } } })
    return id
  }
  const run = async (prompt: SavedPrompt, extra = '') => {
    const ok = runSavedPrompt({ prompt, extra })
    await vi.waitFor(() => expect(useAiStore.getState().busy).toBe(false))
    return ok
  }
  beforeEach(() => {
    sent.length = 0
    reply = 'Done.'
    useAiStore.setState({ turns: [], busy: false, contextWindow: { tokens: 32_000, source: 'set' } })
    useSavedPromptsStore.setState({ note: '' })
    useWorkspaceStore.setState({ selection: '', activeChapterId: chapter('Mira pulled her hood low.') })
  })

  it('sends the chapter’s text with one that works on the chapter, and shows it did', async () => {
    reply = 'Here:\n```edits\n[{"quote":"pulled","replacement":"tugged","note":"smaller"}]\n```'
    expect(await run(summary, 'In French.')).toBe(true)
    expect(sent[0][0].content).toContain('Mira pulled her hood low.')
    expect(sent[0].at(-1)!.content).toBe('Summarize this chapter in three lines.\n\nIn French.')
    const [asked, answer] = useAiStore.getState().turns
    expect(asked.attachedChapter).toEqual({ title: 'The Lantern Road', share: 1 })
    expect(answer.edits).toHaveLength(1)
  })

  it('says how much went when the chapter is too long for the model', async () => {
    chapter('word '.repeat(10_000))
    useAiStore.setState({ contextWindow: { tokens: 8000, source: 'set' } })
    await run(summary)
    expect(useAiStore.getState().turns[0].attachedChapter!.share).toBeCloseTo(0.32, 2)
    expect(sent[0][0].content).toContain('cut for length')
    expect(sent[0][0].content.length).toBeLessThan(25_000)
  })

  it('sends the selection with one that works on a passage, and asks for one when there’s none', async () => {
    expect(await run(punch)).toBe(false)
    expect(useSavedPromptsStore.getState().note).toMatch(/Select one/)
    expect(sent).toHaveLength(0)
    useWorkspaceStore.setState({ selection: 'her hood' })
    expect(await run(punch)).toBe(true)
    expect(useSavedPromptsStore.getState().note).toBe('')
    expect(useAiStore.getState().turns[0].attached).toBe('her hood')
  })

  it('gives a draft, with no edits asked for, when it answers in prose', async () => {
    await run({ ...summary, draft: true })
    expect(sent[0][0].content).toContain('Reply with prose only.')
    expect(sent[0][0].content).not.toContain('```edits')
    expect(useAiStore.getState().turns[1].prose).toBe(true)
  })

  it('doesn’t send an empty chapter', async () => {
    chapter('')
    expect(await run(summary)).toBe(false)
    expect(useSavedPromptsStore.getState().note).toMatch(/empty/)
  })
})
