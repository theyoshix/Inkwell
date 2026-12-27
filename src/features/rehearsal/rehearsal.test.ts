// @vitest-environment happy-dom
import type { JSONContent } from '@tiptap/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.hoisted(() => {
  globalThis.fetch = (() => Promise.reject(new TypeError('Failed to fetch'))) as typeof fetch
})
const model = vi.hoisted(() => ({ replies: [] as string[], asked: [] as { role: string; content: string }[][] }))
vi.mock('@/features/ai/providers', async (original) => ({
  ...(await original<typeof import('@/features/ai/providers')>()),
  createProvider: () => ({
    async *streamChat({ messages }: { messages: { role: string; content: string }[] }) {
      model.asked.push(messages)
      yield model.replies.shift() ?? ''
    },
  }),
}))

import type { Project } from '@/domain/types'
import { useAiStore } from '@/features/ai/aiStore'
import { answerPlainly } from '@/features/ai/askRequest'
import { planAction } from '@/features/ai/chatActions'
import { plainRequest } from '@/features/ai/requests'
import { runActions } from '@/features/ai/runActions'
import { useProjectStore } from '@/features/project/projectStore'
import { createProjectFromTemplate } from '@/features/project/templates'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { characterMessages, characterNotes, cleanSaid, readReview, speakingOrder, type Rehearsal } from './rehearsal'
import { activeRehearsal, endRehearsal, sayInRehearsal, startRehearsal } from './rehearse'

const M = 'cx_mira'
const V = 'cx_voss'
const para = (text: string): JSONContent => ({ type: 'paragraph', content: [{ type: 'text', text }] })

/** The sample book, with things said in it, and a secret each. */
function book(): Project {
  const p = structuredClone(createProjectFromTemplate('sample', 'The Ember Lantern', 'Ana'))
  const [one, two, three] = p.chapterOrder
  p.chapters[one].content = { type: 'doc', content: [para('“Not my lantern, not my problem,” Mira said.')] }
  p.chapters[two].content = { type: 'doc', content: [para('“She went east,” Voss said. “Toward the marsh.”'), para('“I am not afraid of you,” Mira said.')] }
  p.chapters[three].content = { type: 'doc', content: [para('“I was wrong about the light,” Mira said.')] }
  p.codex[M].fields.Secret = 'She stole the lantern.'
  p.codex[M].changes = [{ id: 'f', field: 'Secret', chapterId: three, value: 'She gave it back.' }]
  p.codex[V].fields.Secret = 'He let her go.'
  return p
}
const talk = (p: Project, patch: Partial<Rehearsal> = {}): Rehearsal => ({ id: 'r', cast: [M], chapterId: p.chapterOrder[1], ...patch })

describe('what a character is told', () => {
  it('is their card and lines up to that chapter', () => {
    const p = book()
    const notes = characterNotes(p, M, p.chapterOrder[1], 8192)
    expect(notes).toContain('Voice & Tone: Wry')
    expect(notes).toContain('She stole the lantern.')
    expect(notes).toContain('Not my lantern, not my problem')
    expect(notes).toContain('I am not afraid of you')
    expect(notes).not.toContain('I was wrong')
    expect(notes).not.toContain('She went east')
    expect(characterNotes(p, M, p.chapterOrder[2], 8192)).toContain('She gave it back.')
  })

  it('leaves out what only the other one knows', () => {
    const p = book()
    const [system] = characterMessages(p, talk(p, { cast: [M, V] }), M, [], 8192)
    expect(system.content).toContain('Captain Voss')
    expect(system.content).not.toContain('He let her go.')
    expect(characterMessages(p, talk(p, { cast: [M, V] }), V, [], 8192)[0].content).not.toContain('She stole')
  })

  it('takes turns: their words as theirs, the rest as said to them', () => {
    const p = book()
    const messages = characterMessages(p, talk(p, { cast: [M, V] }), M, [{ text: 'They meet at the well.' }, { speaker: M, text: 'You again.' }, { speaker: V, text: 'Me again.' }], 8192)
    expect(messages.slice(1)).toEqual([
      { role: 'user', content: '[They meet at the well.]' },
      { role: 'assistant', content: 'You again.' },
      { role: 'user', content: 'Captain Voss: Me again.' },
    ])
    expect(characterMessages(p, talk(p, { as: V }), M, [{ text: 'Why run?' }], 8192)).toMatchObject([{ content: expect.stringContaining('You are talking with Captain Voss') }, { role: 'user', content: 'Why run?' }])
  })
})

describe('who speaks, and what they said', () => {
  it('is whoever the direction names first, else whoever didn’t speak last', () => {
    const p = book()
    const r = talk(p, { cast: [M, V] })
    expect(speakingOrder(p, r, [], '')).toEqual([M, V])
    expect(speakingOrder(p, r, [], 'Voss sees the lantern; Mira hides it.')).toEqual([V, M])
    expect(speakingOrder(p, r, [{ speaker: M, text: 'x' }])).toEqual([V, M])
  })

  it('is only their words', () => {
    expect(cleanSaid('<think>hm</think>**Mira:** *shrugs* Not me.\nCaptain Voss: Liar.', 'Mira', ['Captain Voss'])).toBe('*shrugs* Not me.')
    expect(cleanSaid('“Not me.”', 'Mira')).toBe('Not me.')
    expect(cleanSaid('“Not me,” she said. “Him.”', 'Mira')).toBe('“Not me,” she said. “Him.”')
  })
})

describe('asking for one', () => {
  const p = book()
  const read = (message: string) => {
    const r = plainRequest(message, { project: p, openChapter: p.chapterOrder[1], selection: '', companion: 'Lunaris', memory: false })
    return r && 'actions' in r ? r.actions[0] : r
  }
  it('is understood in so many words', () => {
    expect(read('Talk to Mira')).toEqual({ action: 'rehearse', names: ['Mira'] })
    expect(read('Lunaris, can I speak with the thief?')).toEqual({ action: 'rehearse', names: ['Mira'] })
    expect(read('Interview Mira as Voss in chapter 1.')).toEqual({ action: 'rehearse', names: ['Mira'], as: 'Captain Voss', chapter: 'The Lantern Road' })
    const pair = { action: 'rehearse', names: ['Mira', 'Captain Voss'] }
    for (const m of ['Rehearse Mira and Voss', 'Rehearse a scene between Mira and Voss', 'Put Mira and Voss in a room together', 'Let’s rehearse with Mira and Voss', 'Have Mira and Voss talk to each other']) expect(read(m), m).toEqual(pair)
    expect(read('Put Mira and Voss in a scene: They meet at the Well.')).toEqual({ ...pair, setup: 'They meet at the Well.' })
    expect(read('Go over the rehearsal')).toEqual({ ask: 'rehearsal' })
  })
  it('leaves the rest to the companion', () => {
    for (const m of ['Talk to me about Mira', 'Talk to Mira’s mother', 'Put Mira in a scene', 'Put Mira and the wolf in a scene', 'Should Mira talk to Voss?']) expect(read(m), m).toBeNull()
  })
  it('says what they’re voiced from', () => {
    expect(planAction(p, { action: 'rehearse', names: ['Mira'] }, true, [], p.chapterOrder[1])).toMatchObject({ ok: true, title: 'Talk with Mira', detail: 'Voiced from their card and 2 lines of theirs · As of “Ashfall”' })
    expect(planAction(p, { action: 'rehearse', names: ['Nobody'] })).toMatchObject({ ok: false })
  })
})

describe('in the chat', () => {
  const turns = () => useAiStore.getState().turns
  const settled = () => vi.waitFor(() => expect(useAiStore.getState().busy).toBe(false))
  beforeEach(async () => {
    localStorage.clear()
    model.asked = []
    model.replies = []
    useAiStore.setState({ turns: [], busy: false, rehearsal: undefined })
    const p = book()
    await useProjectStore.getState().createProject(p, 'localStorage')
    useWorkspaceStore.setState({ view: 'write', activeChapterId: p.chapterOrder[1], selection: '', aiPanelOpen: true })
  })

  it('goes to the character while it’s on, and never into the companion’s talk', async () => {
    answerPlainly('Talk to Mira')
    expect(activeRehearsal()).toBeUndefined()
    runActions('g', [turns()[1].actions![0].action])
    await vi.waitFor(() => expect(activeRehearsal()?.cast).toEqual([M]))
    model.replies = ['Mira: Ask me something harder.']
    // A request to the companion is just something said to her here.
    expect(answerPlainly('Summarize this chapter')).toBe(true)
    await settled()
    expect(turns().at(-1)).toMatchObject({ speaker: { id: M, name: 'Mira' }, content: 'Ask me something harder.', local: true })
    answerPlainly('End the rehearsal.')
    expect(activeRehearsal()).toBeUndefined()
    model.replies = ['Hello!']
    await useAiStore.getState().send('Hi')
    expect(JSON.stringify(model.asked.at(-1)!.slice(1))).not.toContain('something harder')
  })

  it('lets two go on, each hearing the other', async () => {
    model.replies = ['You again.', 'Me again.']
    startRehearsal({ cast: [M, V] }, 'They meet at the well.')
    await vi.waitFor(() => expect(turns().at(-1)!.content).toBe('Me again.'))
    await settled()
    expect(model.asked[1].at(-1)!.content).toContain('Mira: You again.')
    const said = turns().length
    model.replies = ['Leave me be.', 'No.']
    sayInRehearsal('Go on.')
    await vi.waitFor(() => expect(turns().at(-1)!.content).toBe('No.'))
    expect(turns()).toHaveLength(said + 2)
  })

  it('is gone over afterwards, only for their cards and lines, and changes nothing itself', async () => {
    const before = useProjectStore.getState().project
    model.replies = ['I joke when I’m scared.']
    startRehearsal({ cast: [M], chapterId: before.chapterOrder[1] })
    sayInRehearsal('Are you scared?')
    await settled()
    endRehearsal()
    expect(turns().at(-1)!.suggestions).toEqual(['Go over the rehearsal'])
    model.replies = [
      'She jokes her way out.\n```actions\n[{"action":"update_entry","name":"Mira","summary":"New.","details":{"voice":"Jokes when scared."}},{"action":"add_note","text":"x"},{"action":"update_entry","name":"Voss","details":{"Voice":"y"}}]\n```\n```edits\n[{"quote":"“I am not afraid of you”","replacement":"“Afraid? Of that hat?”","note":"she jokes"},{"quote":"She went east","replacement":"She fled east"}]\n```',
    ]
    expect(answerPlainly('Go over the rehearsal')).toBe(true)
    await settled()
    const last = turns().at(-1)!
    expect(last).toMatchObject({ content: 'She jokes her way out.', chapterId: before.chapterOrder[1] })
    expect(last.speaker).toBeUndefined()
    expect(last.actions!.map((a) => a.action)).toEqual([{ action: 'update_entry', name: 'Mira', aliases: [], details: { 'Voice & Tone': 'Jokes when scared.' } }])
    expect(last.edits).toMatchObject([{ quote: 'I am not afraid of you', replacement: 'Afraid? Of that hat?' }])
    expect(useProjectStore.getState().project).toBe(before)
  })

  it('ends with the conversation, and shows a problem as the companion’s', async () => {
    startRehearsal({ cast: [M] })
    sayInRehearsal('Hello?')
    await settled()
    expect(turns().at(-1)).toMatchObject({ error: true, speaker: undefined })
    useAiStore.getState().clear()
    expect(activeRehearsal()).toBeUndefined()
  })
})

it('drops a change that changes nothing', () => {
  const p = book()
  const same = JSON.stringify([{ action: 'update_entry', name: 'Mira', details: { Voice: p.codex[M].fields['Voice & Tone'] } }])
  expect(readReview(p, talk(p), `Good.\n\`\`\`actions\n${same}\n\`\`\``).actions).toEqual([])
})
