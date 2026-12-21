// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it, vi } from 'vitest'

// The chat store asks the model server for its window when loaded: no server here.
vi.hoisted(() => {
  globalThis.fetch = (() => Promise.reject(new TypeError('Failed to fetch'))) as typeof fetch
})
import { usePrefsStore } from '@/ui/prefs/prefsStore'
import { useProjectStore } from '@/features/project/projectStore'
import { useAiStore, type ChatActionItem, type ConversationTurn } from './aiStore'
import { ActionsCard } from './ActionsCard'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

describe('the actions card', () => {
  it('undoing a group leaves what was remembered as Done (it is still remembered)', async () => {
    usePrefsStore.getState().set({ companionMemory: true })
    const turn: ConversationTurn & { actions: ChatActionItem[] } = {
      id: 'a1',
      role: 'assistant',
      content: '',
      actions: [
        { id: 'n', action: { action: 'add_note', text: 'Wren owes Mira' } },
        { id: 'r', action: { action: 'remember', text: 'Wren is Mira’s sister', about: 'book' } },
      ],
    }
    useAiStore.setState({ turns: [turn] })
    const host = document.createElement('div')
    document.body.append(host)
    const root = createRoot(host)
    const Card = () => <ActionsCard turn={useAiStore((s) => s.turns[0]) as typeof turn} name="Lunaris" />
    await act(async () => root.render(<Card />))
    const button = (label: string) => [...host.querySelectorAll('button')].find((b) => b.textContent === label)!
    await act(async () => button('Do all').click())
    await act(async () => button('Undo').click())
    const statuses = useAiStore.getState().turns[0].actions!.map((a) => a.status)
    expect(statuses).toEqual(['undone', 'done'])
    expect(useProjectStore.getState().project.memories?.map((m) => m.text)).toEqual(['Wren is Mira’s sister'])
    await act(async () => root.unmount())
  })
})
