import { afterEach, describe, expect, it, vi } from 'vitest'
import { createAnthropicProvider } from './anthropic'
import { createOpenAICompatibleProvider } from './openaiCompatible'

/** A fake streaming HTTP response, split into awkward chunks to exercise buffering. */
function sseResponse(events: string[]): Response {
  const raw = events.map((e) => `data: ${e}\n\n`).join('')
  const pieces = raw.match(/[\s\S]{1,7}/g) ?? []
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const p of pieces) controller.enqueue(new TextEncoder().encode(p))
      controller.close()
    },
  })
  return new Response(body, { status: 200 })
}

async function collect(gen: AsyncGenerator<string>) {
  let out = ''
  for await (const chunk of gen) out += chunk
  return out
}

afterEach(() => vi.unstubAllGlobals())

describe('openai-compatible provider', () => {
  it('streams deltas and stops at [DONE]', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      sseResponse([
        JSON.stringify({ choices: [{ delta: { content: 'Hello' } }] }),
        JSON.stringify({ choices: [{ delta: { content: ', writer' } }] }),
        '[DONE]',
      ]),
    )
    vi.stubGlobal('fetch', fetchMock)

    const provider = createOpenAICompatibleProvider({
      kind: 'openai-compatible', baseUrl: 'http://localhost:1234/v1/', model: 'm',
    })
    expect(await collect(provider.streamChat({ messages: [{ role: 'user', content: 'hi' }] }))).toBe('Hello, writer')
    expect(fetchMock.mock.calls[0][0]).toBe('http://localhost:1234/v1/chat/completions')
  })
})

describe('anthropic provider', () => {
  it('sends system separately and streams text deltas', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      sseResponse([
        JSON.stringify({ type: 'message_start' }),
        JSON.stringify({ type: 'content_block_delta', delta: { type: 'text_delta', text: 'Hi' } }),
        JSON.stringify({ type: 'content_block_delta', delta: { type: 'text_delta', text: ' there' } }),
        JSON.stringify({ type: 'message_stop' }),
      ]),
    )
    vi.stubGlobal('fetch', fetchMock)

    const provider = createAnthropicProvider({ kind: 'anthropic', baseUrl: '', model: 'm', apiKey: 'k' })
    const text = await collect(
      provider.streamChat({ messages: [{ role: 'system', content: 'S' }, { role: 'user', content: 'U' }] }),
    )
    expect(text).toBe('Hi there')
    const body = JSON.parse(fetchMock.mock.calls[0][1].body)
    expect(body.system).toBe('S')
    expect(body.messages).toEqual([{ role: 'user', content: 'U' }])
  })
})
