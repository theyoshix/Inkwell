// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest'

// The chat store asks the model server for its window when loaded: no server here.
vi.hoisted(() => {
  globalThis.fetch = (() => Promise.reject(new TypeError('Failed to fetch'))) as typeof fetch
})
import { actionFromCall, actionInstructions, parseActions, planAction, toolInstructions } from '@/features/ai/chatActions'
import { chatTools } from '@/features/ai/chatTools'
import { runActions } from '@/features/ai/runActions'
import { keepLive } from '@/features/project/history'
import { useProjectStore } from '@/features/project/projectStore'
import { usePrefsStore } from '@/ui/prefs/prefsStore'
import { cleanMemory, MEMORY_LIMIT, MEMORY_MAX_CHARS, memoryPrompt, withEdited, withMemory } from './memory'
import { forgetEverything, memoryContext, remember, useMemoryStore } from './memoryStore'
import { keptTurns, turnsToKeep } from './keptChat'
import { projectRepository } from '@/features/project/repository'
import { useAiStore } from '@/features/ai/aiStore'
import type { ConversationTurn } from '@/features/ai/aiStore'

const m = (text: string, id = text) => ({ id, text, at: 0 })

describe('memories', () => {
  it('keeps one tidy line, cut to length', () => {
    expect(cleanMemory('  British\n  spelling ')).toBe('British spelling')
    expect(cleanMemory('x'.repeat(400))).toHaveLength(MEMORY_MAX_CHARS)
  })

  it('adds new things, not the same thing twice, and drops the oldest past the limit', () => {
    const one = withMemory([], 'Be blunt about pacing', 1, 'a')
    expect(one).toEqual([{ id: 'a', text: 'Be blunt about pacing', at: 1 }])
    expect(withMemory(one, 'be blunt about pacing!')).toBe(one)
    const many = Array.from({ length: MEMORY_LIMIT }, (_, i) => m(`thing ${i}`))
    expect(withMemory(many, 'new').map((x) => x.text)).toEqual([...many.slice(1).map((x) => x.text), 'new'])
  })

  it('edits, and forgets when the text is emptied', () => {
    expect(withEdited([m('a'), m('b')], 'a', 'A!')).toEqual([m('A!', 'a'), m('b')])
    expect(withEdited([m('a'), m('b')], 'a', '  ')).toEqual([m('b')])
  })

  it('tells her to use memories quietly, and says nothing when there are none', () => {
    expect(memoryPrompt([], [])).toBe('')
    const prompt = memoryPrompt([m("Voss doesn't die")], [m('British spelling')])
    expect(prompt).toMatch(/never list them, quote them back or bring them up on your own/)
    expect(prompt).toContain("About this book:\n- Voss doesn't die")
    expect(prompt).toContain('About the writer:\n- British spelling')
  })
})

describe('memory in the app', () => {
  beforeEach(() => {
    localStorage.clear()
    usePrefsStore.getState().set({ companionMemory: false })
    useMemoryStore.getState().setYou([])
    useProjectStore.getState().setMemories([])
  })

  it('gives her nothing while memory is off', () => {
    remember('you', 'British spelling')
    expect(memoryContext()).toBe('')
    usePrefsStore.getState().set({ companionMemory: true })
    expect(memoryContext()).toContain('British spelling')
  })

  it('keeps "you" on this computer and "book" in the project, and forgets both', () => {
    remember('you', 'British spelling')
    remember('book', 'Mira forgives no one')
    expect(JSON.parse(localStorage.getItem('inkwell:memory')!)[0].text).toBe('British spelling')
    expect(useProjectStore.getState().project.memories?.[0].text).toBe('Mira forgives no one')
    forgetEverything()
    expect(localStorage.getItem('inkwell:memory')).toBeNull()
    expect(useProjectStore.getState().project.memories).toBeUndefined()
  })

  it('remembers through the action card only while memory is on', () => {
    const action = { action: 'remember', text: 'No epilogue', about: 'book' } as const
    expect(runActions('g1', [action])).toEqual(['Memory is off (Settings → Companion → Memory).'])
    usePrefsStore.getState().set({ companionMemory: true })
    expect(runActions('g2', [action])).toEqual([null])
    expect(runActions('g3', [action])).toEqual(['That’s already remembered.'])
  })

  it('never brings a forgotten memory back with undo', () => {
    const before = { ...useProjectStore.getState().project, memories: [m('secret')] }
    const live = { ...before, memories: undefined }
    expect(keepLive(before, live).memories).toBeUndefined()
  })
})

describe('the remember action', () => {
  it('is read from a block or a tool call', () => {
    expect(parseActions('[{"action": "remember", "text": "British spelling", "about": "you"}]')).toEqual([{ action: 'remember', text: 'British spelling', about: 'you' }])
    expect(actionFromCall({ name: 'remember', args: { text: 'No epilogue' } })).toEqual({ action: 'remember', text: 'No epilogue', about: 'book' })
    expect(actionFromCall({ name: 'remember', args: { text: ' ' } })).toBeNull()
  })

  it('is offered only while memory is on', () => {
    expect(actionInstructions()).not.toContain('remember')
    expect(actionInstructions(true)).toContain('"action": "remember"')
    expect(chatTools(false).some((t) => t.name === 'remember')).toBe(false)
    expect(chatTools(true).some((t) => t.name === 'remember')).toBe(true)
    expect(toolInstructions(true)).toMatch(/Only when they ask/)
  })

  it('says on its card where it will be kept', () => {
    const project = useProjectStore.getState().project
    expect(planAction(project, { action: 'remember', text: 'Be blunt', about: 'you' })).toEqual({ ok: true, title: 'Remember, about you', detail: 'Be blunt' })
  })
})

describe('kept chat', () => {
  const t = (id: string, patch: Partial<ConversationTurn> = {}): ConversationTurn => ({ id, role: 'user', content: id, ...patch })

  it('keeps finished turns, not errors or empty ones', () => {
    expect(turnsToKeep([t('a'), t('b', { error: true }), t('c', { content: ' ' }), t('d')]).map((x) => x.id)).toEqual(['a', 'd'])
  })

  it('keeps the note of the earlier talk, even past the most turns kept', () => {
    const many = Array.from({ length: 250 }, (_, i) => t(String(i), i === 3 ? { note: 'n' } : {}))
    expect(turnsToKeep(many).map((x) => x.id)).toEqual(['3', ...many.slice(-200).map((x) => x.id)])
  })

  it('reads back only well-formed turns', () => {
    expect(keptTurns([t('a'), { id: 1 }, null, { id: 'b', role: 'system', content: 'x' }, t('c', { role: 'assistant' })]).map((x) => x.id)).toEqual(['a', 'c'])
  })
})

describe('kept chat and Save as', () => {
  it('moves the kept conversation to the new folder instead of emptying it', async () => {
    const saved = vi.spyOn(projectRepository, 'saveChat').mockResolvedValue()
    vi.spyOn(projectRepository, 'save').mockResolvedValue()
    vi.spyOn(projectRepository, 'writeBackup').mockResolvedValue()
    useAiStore.setState({ turns: [{ id: 't', role: 'user', content: 'Hello' }] })
    useProjectStore.setState({ location: 'C:/A' })
    useProjectStore.getState().setKeepChat(true)
    await vi.waitFor(() => expect(saved).toHaveBeenCalledWith('C:/A', expect.any(Array)))
    useProjectStore.setState({ location: 'C:/B' }) // Save as…
    await vi.waitFor(() => expect(saved).toHaveBeenCalledWith('C:/B', [expect.objectContaining({ content: 'Hello' })]))
    expect(useAiStore.getState().turns).toHaveLength(1)
    vi.restoreAllMocks()
  })
})
