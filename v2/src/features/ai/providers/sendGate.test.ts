import { afterEach, describe, expect, it } from 'vitest'
import { gated, hostOf, isLocalServer, modelErrorText, SendHeld, setSendCheck, type PendingSend } from './sendGate'
import type { ChatProvider } from './types'

describe('isLocalServer', () => {
  it.each([
    'http://localhost:1234/v1',
    'http://127.0.0.1:11434/v1',
    'http://[::1]:5001/v1',
    'http://192.168.1.20:1234/v1',
    'http://10.0.0.5/v1',
    'http://172.20.3.4/v1',
    'http://gaming-pc.local:1234/v1',
    'http://ollama.lan/v1',
  ])('%s is local', (url) => expect(isLocalServer(url)).toBe(true))

  it.each(['https://api.anthropic.com', 'https://openrouter.ai/api/v1', 'http://172.32.0.1/v1', 'http://8.8.8.8/v1', 'not a url', 'https://localhost.evil.com/v1'])(
    '%s is not',
    (url) => expect(isLocalServer(url)).toBe(false),
  )

  it('reads hosts', () => {
    expect(hostOf('https://API.Groq.com/openai/v1')).toBe('api.groq.com')
    expect(hostOf('nope')).toBe('')
  })
})

describe('gated', () => {
  afterEach(() => setSendCheck(null))
  const inner: ChatProvider = {
    async *streamChat() {
      yield 'hi'
    },
  }
  const collect = async (p: ChatProvider) => {
    let out = ''
    for await (const c of p.streamChat({ messages: [{ role: 'user', content: 'x' }] })) out += c
    return out
  }

  it('asks the check about cloud requests only', async () => {
    const seen: PendingSend[] = []
    setSendCheck(async (p) => void seen.push(p))
    await collect(gated(inner, { kind: 'openai-compatible', baseUrl: 'http://localhost:1234/v1', model: 'm' }))
    expect(seen).toEqual([])
    expect(await collect(gated(inner, { kind: 'anthropic', baseUrl: 'https://api.anthropic.com', model: 'claude' }))).toBe('hi')
    expect(seen.map((p) => [p.host, p.model, p.request.messages[0].content])).toEqual([['api.anthropic.com', 'claude', 'x']])
  })

  it("doesn't send when the check says no", async () => {
    let sent = false
    const spy: ChatProvider = {
      async *streamChat() {
        sent = true
        yield 'no'
      },
    }
    setSendCheck(async () => {
      throw new SendHeld('local-only', 'Blocked.')
    })
    await expect(collect(gated(spy, { kind: 'anthropic', baseUrl: 'https://api.anthropic.com', model: 'c' }))).rejects.toThrow('Blocked.')
    expect(sent).toBe(false)
  })

  it('words errors for display', () => {
    expect(modelErrorText(new SendHeld('declined', 'Not sent.'))).toBe('Not sent.')
    expect(modelErrorText(new Error('boom'))).toBe("Couldn't reach the model: boom")
  })
})
