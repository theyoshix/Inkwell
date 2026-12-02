import { beforeEach, describe, expect, it } from 'vitest'
import { createProvider, SendHeld, type PendingSend } from '@/features/ai/providers'
import { usePrefsStore } from '@/ui/prefs/prefsStore'
import { useSendReviewStore } from './sendReviewStore'

const pending = (signal?: AbortSignal): PendingSend => ({ host: 'api.example.com', model: 'm', request: { messages: [{ role: 'user', content: 'hello' }], signal } })
const cloud = { kind: 'openai-compatible' as const, baseUrl: 'https://api.example.com/v1', model: 'm' }
const flush = () => new Promise((r) => setTimeout(r, 0))

describe('send review', () => {
  beforeEach(() => {
    usePrefsStore.getState().set({ localOnly: false, reviewCloudSends: true })
    useSendReviewStore.setState({ queue: [] })
  })

  it('holds a request until the writer answers', async () => {
    const sent = useSendReviewStore.getState().ask(pending())
    expect(useSendReviewStore.getState().queue).toHaveLength(1)
    useSendReviewStore.getState().answer(true)
    await expect(sent).resolves.toBeUndefined()
    expect(useSendReviewStore.getState().queue).toHaveLength(0)
  })

  it('turns down a request as SendHeld', async () => {
    const sent = useSendReviewStore.getState().ask(pending())
    useSendReviewStore.getState().answer(false)
    await expect(sent).rejects.toMatchObject({ reason: 'declined', message: 'Not sent: you chose not to send this to api.example.com.' })
  })

  it('drops a request cancelled while waiting', async () => {
    const abort = new AbortController()
    const sent = useSendReviewStore.getState().ask(pending(abort.signal))
    abort.abort()
    await expect(sent).rejects.toMatchObject({ name: 'AbortError' })
    expect(useSendReviewStore.getState().queue).toHaveLength(0)
  })

  it('"stop asking" sends everything waiting and turns the review off', async () => {
    const a = useSendReviewStore.getState().ask(pending())
    const b = useSendReviewStore.getState().ask(pending())
    useSendReviewStore.getState().answer(true, { stopAsking: true })
    await expect(Promise.all([a, b])).resolves.toEqual([undefined, undefined])
    expect(usePrefsStore.getState().reviewCloudSends).toBe(false)
  })

  it('blocks cloud requests outright with "local models only"', async () => {
    usePrefsStore.getState().set({ localOnly: true })
    const stream = createProvider(cloud).streamChat({ messages: [{ role: 'user', content: 'x' }] })
    await expect(stream.next()).rejects.toBeInstanceOf(SendHeld)
    expect(useSendReviewStore.getState().queue).toHaveLength(0)
  })

  it('shows cloud requests made through any provider', async () => {
    const stream = createProvider(cloud).streamChat({ messages: [{ role: 'user', content: 'x' }] })
    const next = stream.next()
    await flush()
    expect(useSendReviewStore.getState().queue[0]?.host).toBe('api.example.com')
    useSendReviewStore.getState().answer(false)
    await expect(next).rejects.toMatchObject({ reason: 'declined' })
  })
})
