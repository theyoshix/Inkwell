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
    expect(calls).toEqual([{ id: 'call_1', name: 'add_note', args: { text: 'Wren returns' } }, { id: 'call_2', name: 'add_note', args: {}, unreadable: true }])
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).tools[0]).toEqual({ type: 'function', function: tools[0] })
  })

  it('anthropic: sends tools and reads tool_use blocks', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      sseResponse([
        JSON.stringify({ type: 'content_block_start', index: 0, content_block: { type: 'text' } }),
        JSON.stringify({ type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'Adding a note.' } }),
        JSON.stringify({ type: 'content_block_stop', index: 0 }),
        JSON.stringify({ type: 'content_block_start', index: 1, content_block: { type: 'tool_use', id: 'toolu_1', name: 'add_note' } }),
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
    expect(calls).toEqual([{ id: 'toolu_1', name: 'add_note', args: { text: 'Wren returns' } }])
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).tools[0]).toEqual({ name: 'add_note', description: 'Add a note', input_schema: tools[0].parameters })
  })

  it('sends no tools when none are given', async () => {
    const fetchMock = vi.fn().mockResolvedValue(sseResponse(['[DONE]']))
    vi.stubGlobal('fetch', fetchMock)
    await collect(createOpenAICompatibleProvider({ kind: 'openai-compatible', baseUrl: 'http://localhost:1234/v1', model: 'm' }).streamChat({ messages: [] }))
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).not.toHaveProperty('tools')
  })
})

describe('thinking and cut-off replies', () => {
  const delta = (d: object, finish_reason: string | null = null) => JSON.stringify({ choices: [{ delta: d, finish_reason }] })
  const local = createOpenAICompatibleProvider({ kind: 'openai-compatible', baseUrl: 'http://localhost:1234/v1', model: 'thinker' })
  const body = (fetchMock: ReturnType<typeof vi.fn>, n = 0) => JSON.parse(fetchMock.mock.calls[n][1].body)
  const serve = (...answers: Response[]) => {
    const fetchMock = vi.fn()
    for (const a of answers) fetchMock.mockResolvedValueOnce(a)
    vi.stubGlobal('fetch', fetchMock)
    return fetchMock
  }

  it('sets no limit of its own, and leaves thinking out of the reply', async () => {
    const fetchMock = serve(sseResponse([delta({ reasoning_content: 'Hmm.' }), delta({ content: 'Rain.' }), delta({}, 'stop'), '[DONE]']))
    const onThinking = vi.fn()
    const onEnd = vi.fn()
    expect(await collect(local.streamChat({ messages: [], onThinking, onEnd }))).toBe('Rain.')
    expect(onThinking).toHaveBeenCalledOnce()
    expect(onEnd).toHaveBeenCalledWith({ cut: false })
    expect(body(fetchMock)).not.toHaveProperty('max_tokens')
    expect(body(fetchMock)).not.toHaveProperty('reasoning_effort')
  })

  it('takes thinking written as text out too, however it is split up', async () => {
    serve(sseResponse([delta({ content: '<thi' }), delta({ content: 'nk>So a < b' }), delta({ content: ' then.</th' }), delta({ content: 'ink>\n\nThe rain <3 ' }), delta({ content: 'fell <' }), '[DONE]']))
    expect(await collect(local.streamChat({ messages: [] }))).toBe('The rain <3 fell <')
  })

  it('says when a reply was cut short, and when thinking was all there was', async () => {
    serve(sseResponse([delta({ content: 'The rain' }), delta({}, 'length'), '[DONE]']), sseResponse([delta({ reasoning_content: 'Hmm.' }), delta({}, 'length'), '[DONE]']), sseResponse([delta({ content: 'Short.' }), '[DONE]']), sseResponse([delta({}, 'length'), '[DONE]']))
    const onEnd = vi.fn()
    await collect(local.streamChat({ messages: [], onEnd }))
    expect(onEnd).toHaveBeenCalledWith({ cut: true })
    // It's asked again without thinking; if it was told not to already, there's nothing for it.
    expect(await collect(local.streamChat({ messages: [] }))).toBe('Short.')
    await expect(collect(local.streamChat({ messages: [], think: false }))).rejects.toThrow(/still thinking/)
  })

  it('fails when the server fails after it started answering', async () => {
    serve(sseResponse([JSON.stringify({ error: { message: 'exceeds the available context size' } })]))
    await expect(collect(local.streamChat({ messages: [] }))).rejects.toThrow('context size')
  })

  it('asks for no thinking, and goes without the setting where it is refused', async () => {
    const fetchMock = serve(new Response('{"error":"unknown field reasoning_effort"}', { status: 400 }), sseResponse([delta({ content: '[]' }), '[DONE]']), sseResponse([delta({ content: '[]' }), '[DONE]']))
    expect(await collect(local.streamChat({ messages: [], think: false }))).toBe('[]')
    await collect(local.streamChat({ messages: [], think: false }))
    expect(fetchMock.mock.calls.map((_, n) => body(fetchMock, n).reasoning_effort)).toEqual(['none', undefined, undefined])
  })
})

describe('sending back what came of a call', () => {
  const messages = [
    { role: 'user' as const, content: 'Add Wren and Voss.' },
    { role: 'assistant' as const, content: '', calls: [{ id: 'a', name: 'add_entry', args: { name: 'Wren' } }, { id: 'b', name: 'add_entry', args: { name: 'Voss' } }] },
    { role: 'tool' as const, callId: 'a', content: 'Done.' },
    { role: 'tool' as const, callId: 'b', content: 'Done.' },
  ]
  const sent = async (provider: ReturnType<typeof createAnthropicProvider>) => {
    const fetchMock = vi.fn().mockResolvedValue(sseResponse([JSON.stringify({ type: 'message_stop' })]))
    vi.stubGlobal('fetch', fetchMock)
    await collect(provider.streamChat({ messages }))
    return JSON.parse(fetchMock.mock.calls[0][1].body).messages
  }

  it('in each protocol’s own way', async () => {
    const openai = await sent(createOpenAICompatibleProvider({ kind: 'openai-compatible', baseUrl: 'http://localhost:1/v1', model: 'm' }))
    expect(openai[1].tool_calls[0]).toEqual({ id: 'a', type: 'function', function: { name: 'add_entry', arguments: '{"name":"Wren"}' } })
    expect(openai[3]).toEqual({ role: 'tool', tool_call_id: 'b', content: 'Done.' })
    const anthropic = await sent(createAnthropicProvider({ kind: 'anthropic', baseUrl: '', model: 'm' }))
    expect(anthropic).toHaveLength(3)
    expect(anthropic[1].content).toEqual([{ type: 'tool_use', id: 'a', name: 'add_entry', input: { name: 'Wren' } }, { type: 'tool_use', id: 'b', name: 'add_entry', input: { name: 'Voss' } }])
    expect(anthropic[2]).toEqual({ role: 'user', content: [{ type: 'tool_result', tool_use_id: 'a', content: 'Done.' }, { type: 'tool_result', tool_use_id: 'b', content: 'Done.' }] })
  })
})
