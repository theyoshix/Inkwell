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

describe('native tool calls', () => {
  const tools = [{ name: 'add_note', description: 'Add a note', parameters: { type: 'object', properties: { text: { type: 'string' } } } }]

  it('openai-compatible: sends tools and assembles streamed calls', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      sseResponse([
        JSON.stringify({ choices: [{ delta: { content: 'Noting it.' } }] }),
        JSON.stringify({ choices: [{ delta: { tool_calls: [{ index: 0, function: { name: 'add_note', arguments: '{"te' } }] } }] }),
        JSON.stringify({ choices: [{ delta: { tool_calls: [{ index: 0, function: { arguments: 'xt": "Wren returns"}' } }] } }] }),
        JSON.stringify({ choices: [{ delta: { tool_calls: [{ index: 1, function: { name: 'add_note', arguments: '{broken' } }] } }] }),
        '[DONE]',
      ]),
    )
    vi.stubGlobal('fetch', fetchMock)
    const calls: unknown[] = []
    const provider = createOpenAICompatibleProvider({ kind: 'openai-compatible', baseUrl: 'https://api.openai.com/v1', model: 'm' })
    const text = await collect(provider.streamChat({ messages: [{ role: 'user', content: 'note' }], tools, onToolCall: (c) => calls.push(c) }))
    expect(text).toBe('Noting it.')
    expect(calls).toEqual([{ name: 'add_note', args: { text: 'Wren returns' } }])
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).tools[0]).toEqual({ type: 'function', function: tools[0] })
  })

  it('anthropic: sends tools and reads tool_use blocks', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      sseResponse([
        JSON.stringify({ type: 'content_block_start', index: 0, content_block: { type: 'text' } }),
        JSON.stringify({ type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'Adding a note.' } }),
        JSON.stringify({ type: 'content_block_stop', index: 0 }),
        JSON.stringify({ type: 'content_block_start', index: 1, content_block: { type: 'tool_use', name: 'add_note' } }),
        JSON.stringify({ type: 'content_block_delta', index: 1, delta: { type: 'input_json_delta', partial_json: '{"text": ' } }),
        JSON.stringify({ type: 'content_block_delta', index: 1, delta: { type: 'input_json_delta', partial_json: '"Wren returns"}' } }),
        JSON.stringify({ type: 'content_block_stop', index: 1 }),
        JSON.stringify({ type: 'message_stop' }),
      ]),
    )
    vi.stubGlobal('fetch', fetchMock)
    const calls: unknown[] = []
    const provider = createAnthropicProvider({ kind: 'anthropic', baseUrl: '', model: 'm', apiKey: 'k' })
    const text = await collect(provider.streamChat({ messages: [{ role: 'user', content: 'note' }], tools, onToolCall: (c) => calls.push(c) }))
    expect(text).toBe('Adding a note.')
    expect(calls).toEqual([{ name: 'add_note', args: { text: 'Wren returns' } }])
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).tools[0]).toEqual({ name: 'add_note', description: 'Add a note', input_schema: tools[0].parameters })
  })

  it('sends no tools when none are given', async () => {
    const fetchMock = vi.fn().mockResolvedValue(sseResponse(['[DONE]']))
    vi.stubGlobal('fetch', fetchMock)
    await collect(createOpenAICompatibleProvider({ kind: 'openai-compatible', baseUrl: 'http://localhost:1234/v1', model: 'm' }).streamChat({ messages: [] }))
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).not.toHaveProperty('tools')
  })
})
