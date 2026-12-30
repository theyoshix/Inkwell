import { describe, expect, it } from 'vitest'
import type { ChatMessage } from '@/features/ai/providers'
import { detectWindow, fitConversation, formatTokens, guessWindow, LOCAL_DEFAULT_WINDOW, notesBudget, replyReserve } from './window'

const msg = (role: ChatMessage['role'], words: number): ChatMessage => ({ role, content: 'abcd'.repeat(words) })

describe('guessWindow', () => {
  it('prefers the setting, then a cautious guess', () => {
    expect(guessWindow({ kind: 'openai-compatible', baseUrl: 'http://localhost:1234/v1', contextWindow: 16384 })).toEqual({ tokens: 16384, source: 'set' })
    expect(guessWindow({ kind: 'openai-compatible', baseUrl: 'http://localhost:1234/v1' }).tokens).toBe(LOCAL_DEFAULT_WINDOW)
    expect(guessWindow({ kind: 'anthropic', baseUrl: 'https://api.anthropic.com' }).tokens).toBe(200000)
    expect(guessWindow({ kind: 'openai-compatible', baseUrl: 'https://openrouter.ai/api/v1' }).tokens).toBe(32768)
  })
})

describe('budgets', () => {
  it('scales the reply reserve and the notes share, within bounds', () => {
    expect(replyReserve(2048)).toBe(512)
    expect(replyReserve(8192)).toBe(2048)
    expect(replyReserve(200000)).toBe(4096)
    expect(notesBudget(4096)).toBe(614)
    expect(notesBudget(2048)).toBe(600)
    expect(notesBudget(200000)).toBe(4000)
  })

  it('formats sizes', () => {
    expect(formatTokens(4096)).toBe('4k')
    expect(formatTokens(131072)).toBe('128k')
    expect(formatTokens(200000)).toBe('200k')
    expect(formatTokens(12000)).toBe('12k')
    expect(formatTokens(512)).toBe('512')
  })
})

describe('fitConversation', () => {
  it('leaves everything in when it fits', () => {
    const conv = [msg('user', 10), msg('assistant', 10), msg('user', 10)]
    const fit = fitConversation('system', conv, 4096)
    expect(fit).toMatchObject({ dropped: 0, over: false })
    expect(fit.messages).toBe(conv)
  })

  it('drops the oldest exchange first, keeping it opening with the writer', () => {
    // Each message ~1000 tokens; 4096 leaves 3072 for the request.
    const conv = [msg('user', 1000), msg('assistant', 1000), msg('user', 500), msg('assistant', 500), msg('user', 200)]
    const fit = fitConversation('', conv, 4096)
    expect(fit.dropped).toBe(2)
    expect(fit.messages[0].role).toBe('user')
    expect(fit.messages).toHaveLength(3)
    expect(fit.tokens).toBeLessThanOrEqual(fit.limit)
  })

  it('always keeps the newest message, and says when even that is too much', () => {
    const fit = fitConversation('', [msg('user', 100), msg('assistant', 100), msg('user', 5000)], 4096)
    expect(fit.messages).toHaveLength(1)
    expect(fit.over).toBe(true)
  })

  it('counts the system prompt and extras', () => {
    expect(fitConversation('x'.repeat(4000), [msg('user', 1)], 4096, 500).tokens).toBeGreaterThan(1500)
  })
})

describe('detectWindow', () => {
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

  it("reads LM Studio's loaded length", async () => {
    const fetchFn = async (url: string) => (url.includes('/api/v0/models/') ? json({ id: 'm', loaded_context_length: 8192, max_context_length: 131072 }) : json({}, 404))
    expect(await detectWindow({ baseUrl: 'http://localhost:1234/v1', model: 'm' }, fetchFn)).toMatchObject({ tokens: 8192, source: 'detected' })
  })

  it('goes by the loaded model when LM Studio has no model of that name', async () => {
    const list = [
      { id: 'a', type: 'llm', state: 'not-loaded', max_context_length: 262144 },
      { id: 'e', type: 'embeddings', state: 'loaded', loaded_context_length: 2048 },
      { id: 'g', type: 'vlm', state: 'loaded', loaded_context_length: 60160 },
    ]
    const at = (data: unknown[]) => async (url: string) => (url.endsWith('/api/v0/models') ? json({ data }) : json({ error: "Model with identifier 'local-model' not found" }, 400))
    const detect = (data: unknown[]) => detectWindow({ baseUrl: 'http://localhost:1234/v1', model: 'local-model' }, at(data))
    expect(await detect(list)).toMatchObject({ tokens: 60160, source: 'detected' })
    expect((await detect([...list, { id: 'q', type: 'llm', state: 'loaded', loaded_context_length: 16384 }]))?.tokens).toBe(16384)
    expect(await detect(list.slice(0, 2))).toBeNull()
  })

  it("doesn't count on a model's most before it's loaded", async () => {
    const fetchFn = async () => json({ id: 'm', state: 'not-loaded', max_context_length: 262144 })
    expect((await detectWindow({ baseUrl: 'http://localhost:1234/v1', model: 'm' }, fetchFn))?.tokens).toBe(4096)
  })

  it("reads Ollama's num_ctx, or its default capped by the model", async () => {
    const withCtx = async (url: string) => (url.endsWith('/api/show') ? json({ parameters: 'stop "<eos>"\nnum_ctx 16384', model_info: { 'gemma3.context_length': 131072 } }) : json({}, 404))
    expect((await detectWindow({ baseUrl: 'http://localhost:11434/v1', model: 'gemma3:12b' }, withCtx))?.tokens).toBe(16384)
    const plain = async (url: string) => (url.endsWith('/api/show') ? json({ model_info: { 'llama.context_length': 2048 } }) : json({}, 404))
    expect((await detectWindow({ baseUrl: 'http://localhost:11434/v1', model: 'tiny' }, plain))?.tokens).toBe(2048)
  })

  it('asks nothing of cloud services, and gives up quietly', async () => {
    let asked = false
    const fetchFn = async () => {
      asked = true
      return json({})
    }
    expect(await detectWindow({ baseUrl: 'https://api.groq.com/openai/v1', model: 'm' }, fetchFn)).toBeNull()
    expect(asked).toBe(false)
    const down = async () => {
      throw new TypeError('Failed to fetch')
    }
    expect(await detectWindow({ baseUrl: 'http://localhost:1234/v1', model: 'm' }, down)).toBeNull()
  })
})
