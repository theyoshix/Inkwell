// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest'

// No model server here: anything that reaches for one fails.
vi.hoisted(() => {
  globalThis.fetch = (() => Promise.reject(new TypeError('Failed to fetch'))) as typeof fetch
})
const said = vi.hoisted(() => ({ replies: [] as string[], asked: [] as string[] }))
vi.mock('./providers', async (original) => ({
  ...(await original<typeof import('./providers')>()),
  createProvider: () => ({
    async *streamChat({ messages }: { messages: { content: string }[] }) {
      said.asked.push(messages.map((m) => m.content).join('\n'))
      yield said.replies.shift() ?? 'A reply.'
    },
  }),
}))

import { useProjectStore } from '@/features/project/projectStore'
import { createProjectFromTemplate } from '@/features/project/templates'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { answerPlainly } from './askRequest'
import { useAiStore } from './aiStore'
import { helpGroups, isHelp, plainRequest, type RequestScene } from './requests'
import { runActions } from './runActions'

const project = createProjectFromTemplate('sample', 'The Ember Lantern', 'Ana')
const scene: RequestScene = { project, openChapter: project.chapterOrder[1], selection: '', companion: 'Lunaris', memory: true }
const read = (message: string, patch: Partial<RequestScene> = {}) => plainRequest(message, { ...scene, ...patch })
const action = (message: string, patch: Partial<RequestScene> = {}) => {
  const r = read(message, patch)
  return r && 'actions' in r ? r.actions[0] : r
}

describe('help', () => {
  it('is a call for help only when that’s the whole message', () => {
    for (const m of ['help', 'Help!', 'HELP.', '/help', '?', '/?', '??', 'help me', 'What can you do?', 'What can I ask you?']) expect(isHelp(m), m).toBe(true)
    for (const m of ['Help me with this scene', 'help Mira escape', 'What can you do about the ending?', '', '/', '!']) expect(isHelp(m), m).toBe(false)
  })

  it('lists only things it understands', () => {
    for (const { lines } of helpGroups(scene)) for (const { say } of lines) expect(read(say), say).not.toBeNull()
  })

  it('names two characters who aren’t linked yet, or leaves the line out', () => {
    const say = helpGroups(scene).flatMap((g) => g.lines).map((l) => l.say).find((s) => s.startsWith('Link'))
    // The sample's two characters are linked already.
    expect(say).toBeUndefined()
  })
})

describe('plain requests', () => {
  it('takes manners, dictation and spelling as they come', () => {
    for (const m of ['Summarize this chapter', 'summarise this chapter.', 'Hey Lunaris, could you please summarize this chapter for me?', 'Please sum up the chapter, thanks!', 'Can you write me a short summary of this chapter?', 'Summarize this'])
      expect(action(m), m).toEqual({ action: 'summarize', chapter: 'Ashfall' })
  })

  it('finds chapters by title, number and place', () => {
    expect(action('Summarize chapter three')).toEqual({ action: 'summarize', chapter: 'The Glass Marsh' })
    expect(action('Open “The Lantern Road”')).toEqual({ action: 'open_chapter', title: 'The Lantern Road' })
    expect(action('Go to the next chapter')).toEqual({ action: 'open_chapter', title: 'The Glass Marsh' })
    expect(action('Open the previous chapter')).toEqual({ action: 'open_chapter', title: 'The Lantern Road' })
    expect(action('Open chapter 40')).toEqual({ action: 'open_chapter', title: 'chapter 40' })
  })

  it('tells chapters with one title apart', () => {
    const twins = structuredClone(project)
    for (const id of twins.chapterOrder) twins.chapters[id].title = 'Untitled'
    expect(action('Summarize this chapter', { project: twins })).toEqual({ action: 'summarize', chapter: 'chapter 2' })
  })

  it('understands the rest', () => {
    const cases: [string, unknown][] = [
      ['Proofread this chapter', { action: 'proofread', scope: 'chapter' }],
      ['Check this chapter for typos', { action: 'proofread', scope: 'chapter' }],
      ['Read this chapter and leave notes about pacing', { action: 'read_through', chapter: 'Ashfall', focus: 'pacing' }],
      ['Read through chapter 1', { action: 'read_through', chapter: 'The Lantern Road' }],
      ['Read chapter 1 for loose ends', { action: 'read_through', chapter: 'The Lantern Road', focus: 'loose ends' }],
      ['Read this chapter aloud', { action: 'read_aloud' }],
      ['Read it aloud', null],
      ['Sum up today', { action: 'wrap_up' }],
      ['Write a one-page synopsis', { action: 'synopsis', kind: 'page' }],
      ['Write a long synopsis of my novel', { action: 'synopsis', kind: 'long' }],
      ['Draft the blurb', { action: 'synopsis', kind: 'blurb' }],
      ['Write a synopsis of this chapter', { action: 'summarize', chapter: 'Ashfall' }],
      ['Add Old Tobias as a character.', { action: 'add_entry', name: 'Old Tobias', kind: 'character', summary: '', aliases: [] }],
      ['Create a place called Saltmere', { action: 'add_entry', name: 'Saltmere', kind: 'location', summary: '', aliases: [] }],
      ['Link mira and Glass Marsh as crosses it', { action: 'link', from: 'Mira', to: 'Glass Marsh', label: 'crosses it' }],
      ['Add a note: The moon is wrong. Check!', { action: 'add_note', text: 'The moon is wrong. Check!' }],
      ['Ideas:\n- A flood\n- A letter', { action: 'add_ideas', ideas: ['A flood', 'A letter'] }],
      ['Remember that I write in British English', { action: 'remember', text: expect.stringContaining('British English'), about: 'you' }],
      ['Remember that the tide is always late', { action: 'remember', text: expect.stringContaining('the tide'), about: 'book' }],
      ['Continue this chapter', { ask: 'continue' }],
      ['Continue from here', { ask: 'continueHere' }],
      ['What do you think of this chapter?', { ask: 'feedback' }],
      ['Brainstorm', { ask: 'brainstorm' }],
    ]
    for (const [message, wanted] of cases) expect(action(message), message).toEqual(wanted)
  })

  it('works on the selection when that’s what “this” is', () => {
    const selection = 'the ash on the road'
    expect(action('Proofread this', { selection })).toEqual({ action: 'proofread', scope: 'selection' })
    expect(action('Critique this passage', { selection })).toEqual({ ask: 'feedback' })
    // Summing up a passage is a message, with the passage.
    expect(read('Summarize this', { selection })).toBeNull()
  })

  it('leaves everything looser to the model', () => {
    for (const m of [
      'Should I summarize this chapter?',
      'Summarize this chapter in the voice of Voss',
      'Summarize the book',
      'What happens when they open chapter 3?',
      'continue',
      'keep going',
      'Open the door',
      'Add the man from the inn as a character',
      'Add them as characters',
      'Link Mira and Nobody',
      'Remember that scene where Voss lies?',
      'Proofread chapter 3',
      'Write a synopsis in the style of Pratchett',
      'Critique chapter 3',
      'Read this for me',
      'I want to open the next chapter with a storm',
    ])
      expect(read(m), m).toBeNull()
    expect(read('Remember that the tide is late', { memory: false })).toBeNull()
  })

  it('says to open a chapter when none is open', () => {
    expect(action('Summarize this chapter', { openChapter: undefined })).toEqual({ action: 'summarize' })
    expect(read('Open the next chapter', { openChapter: undefined })).toBeNull()
  })
})

describe('asking in the chat', () => {
  const turns = () => useAiStore.getState().turns
  const settled = () => vi.waitFor(() => expect(useAiStore.getState().busy).toBe(false))

  beforeEach(async () => {
    localStorage.clear()
    said.asked = []
    said.replies = []
    useAiStore.setState({ turns: [], busy: false })
    await useProjectStore.getState().createProject(structuredClone(project), 'localStorage')
    useWorkspaceStore.setState({ view: 'write', activeChapterId: project.chapterOrder[1], selection: '', aiPanelOpen: true })
  })

  it('answers help without the model, and never sends it later', async () => {
    expect(answerPlainly('help!')).toBe(true)
    expect(turns().map((t) => [t.role, t.content.slice(0, 5), t.help])).toEqual([['user', 'help!', undefined], ['assistant', 'Say i', true]])
    expect(said.asked).toEqual([])
    await useAiStore.getState().send('Who is Voss?')
    expect(said.asked).toHaveLength(1)
    expect(said.asked[0]).not.toContain('help!')
    expect(said.asked[0]).not.toContain('Click one to try it')
  })

  it('does nothing until the card is confirmed, then keeps the summary as an undoable synopsis', async () => {
    expect(answerPlainly('Summarize this chapter')).toBe(true)
    expect(said.asked).toEqual([])
    const [card] = turns()[1].actions!
    said.replies = ['Summary: Voss follows the ash east.']
    expect(runActions('g', [card.action])).toEqual([null])
    await settled()
    expect(said.asked[0]).toContain('Captain Voss read the ash')
    const reply = turns().at(-1)!
    expect(reply.content).toBe('Voss follows the ash east.')
    const chapter = () => useProjectStore.getState().project.chapters[project.chapterOrder[1]]
    const before = chapter().synopsis
    expect(runActions('g2', [reply.actions![0].action])).toEqual([null])
    expect(chapter().synopsis).toBe('Voss follows the ash east.')
    useProjectStore.getState().undo()
    expect(chapter().synopsis).toBe(before)
  })

  it('takes several chapters in turn', async () => {
    said.replies = ['One.', 'Two.']
    expect(runActions('g', [{ action: 'summarize', chapter: 'chapter 1' }, { action: 'summarize', chapter: 'chapter 2' }])).toEqual([null, null])
    await vi.waitFor(() => expect(turns().filter((t) => t.actions).map((t) => t.content)).toEqual(['One.', 'Two.']))
    await settled()
  })

  it('sends the message after all when it was misread', async () => {
    answerPlainly('Open chapter 1')
    useAiStore.getState().askInstead(turns()[1].id)
    await settled()
    expect(turns().map((t) => t.content)).toEqual(['Open chapter 1', 'A reply.'])
  })

  it('continues from the end of the chapter, as a draft', async () => {
    expect(answerPlainly('Continue this chapter')).toBe(true)
    await settled()
    expect(turns()[1].prose).toBe(true)
    expect(said.asked[0]).toContain('Toward the Glass Marsh')
  })
})
