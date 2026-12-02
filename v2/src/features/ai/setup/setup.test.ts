import { describe, expect, it } from 'vitest'
import type { ChatProvider, ProviderConfig } from '@/features/ai/providers'
import { parseModelList, probeServer } from './localServers'
import { describeSystem, formatGb, LOCAL_MODELS, modelBudget, suggestModels } from './modelAdvice'
import { testConnection } from './testConnection'

const GB = 1024 ** 3

describe('model advice', () => {
  it('uses a graphics card with enough of its own memory', () => {
    const b = modelBudget({ memory: 32 * GB, memoryAtLeast: false, gpus: [{ name: 'Intel UHD', vram: 0 }, { name: 'RTX 4070', vram: 12 * GB }], vramKnown: true })
    expect(b).toEqual({ on: 'gpu', gb: 12, gpu: 'RTX 4070' })
    // 12 GB less headroom: the three largest that fit, largest first.
    expect(suggestModels(b).map((m) => m.ollama)).toEqual(['qwen3:14b', 'gemma3:12b', 'mistral-nemo'])
  })

  it('falls back to half the main memory, on the processor', () => {
    const b = modelBudget({ memory: 16 * GB, memoryAtLeast: false, gpus: [{ name: 'Intel UHD', vram: 128 * 1024 ** 2 }], vramKnown: true })
    expect(b).toEqual({ on: 'cpu', gb: 8 })
    expect(suggestModels(b)[0].ollama).toBe('qwen3:8b')
  })

  it('always suggests something', () => {
    expect(suggestModels({ on: 'cpu', gb: 1 })).toEqual([LOCAL_MODELS[0]])
    expect(suggestModels(null)).toHaveLength(3)
    expect(modelBudget({ memory: null, memoryAtLeast: false, gpus: [], vramKnown: true })).toBeNull()
  })

  it('describes the computer', () => {
    expect(describeSystem({ memory: 32 * GB, memoryAtLeast: false, gpus: [{ name: 'RTX 4070', vram: 12 * GB }], vramKnown: true })).toBe('32 GB memory · RTX 4070 (12 GB)')
    expect(describeSystem({ memory: 8 * GB, memoryAtLeast: true, gpus: [], vramKnown: true })).toBe('at least 8 GB memory')
    expect(formatGb(7.46)).toBe('7.5 GB')
  })
})

describe('local servers', () => {
  it('reads both kinds of model list', () => {
    expect(parseModelList({ data: [{ id: 'a' }, { id: 'b' }, { id: 'a' }] })).toEqual(['a', 'b'])
    expect(parseModelList({ models: [{ name: 'gemma3:12b' }] })).toEqual(['gemma3:12b'])
    expect(parseModelList('nope')).toEqual([])
  })

  it('reports an unreachable server', async () => {
    const fetchFn = async () => {
      throw new TypeError('Failed to fetch')
    }
    expect(await probeServer('http://localhost:1234/v1', { fetchFn })).toEqual({ reachable: false })
  })
})

/** A fake fetch answering `/models` with a status and list. */
const serving = (status: number, models: string[] = []) => async () => new Response(JSON.stringify({ data: models.map((id) => ({ id })) }), { status })
const replying = (text: string): typeof import('@/features/ai/providers').createProvider => () =>
  ({
    async *streamChat() {
      yield text
    },
  }) as ChatProvider
const failing = (message: string): typeof import('@/features/ai/providers').createProvider => () =>
  ({
    // eslint-disable-next-line require-yield
    async *streamChat() {
      throw new Error(message)
    },
  }) as ChatProvider

const local: ProviderConfig = { kind: 'openai-compatible', baseUrl: 'http://localhost:1234/v1', model: 'gemma-3-12b' }

describe('testConnection', () => {
  it('passes every step when all is well', async () => {
    const r = await testConnection(local, { fetchFn: serving(200, ['gemma-3-12b']), provider: replying('OK') })
    expect(r.ok).toBe(true)
    expect(r.steps.map((s) => s.ok)).toEqual([true, true, true, true])
  })

  it('says how to start a known server that is not running', async () => {
    const r = await testConnection(local, {
      fetchFn: async () => {
        throw new TypeError('Failed to fetch')
      },
    })
    expect(r.ok).toBe(false)
    expect(r.steps.at(-1)?.detail).toContain('Developer tab')
  })

  it('notices a server with no models', async () => {
    const r = await testConnection(local, { fetchFn: serving(200, []) })
    expect(r.steps.at(-1)).toMatchObject({ label: 'The server', ok: false })
  })

  it('warns about a model the server does not list, and offers its models', async () => {
    const r = await testConnection(local, { fetchFn: serving(200, ['qwen3-8b']), provider: failing('404 model not found'), explain: () => 'explained' })
    expect(r.steps.find((s) => s.label === 'The model')?.ok).toBeNull()
    expect(r.steps.at(-1)).toEqual({ label: 'A reply', ok: false, detail: 'explained' })
    expect(r.models).toEqual(['qwen3-8b'])
  })

  it('asks for a key when a service turns the request away', async () => {
    const r = await testConnection({ kind: 'openai-compatible', baseUrl: 'https://api.groq.com/openai/v1', model: 'm' }, { fetchFn: serving(401) })
    expect(r.steps.at(-1)?.detail).toContain('needs an API key')
  })

  it("doesn't contact a cloud service with local models only", async () => {
    let called = false
    const r = await testConnection({ kind: 'anthropic', baseUrl: 'https://api.anthropic.com', model: 'c' }, {
      localOnly: true,
      fetchFn: async () => {
        called = true
        return new Response('')
      },
    })
    expect(r.ok).toBe(false)
    expect(called).toBe(false)
  })

  it('rejects an address that is not one', async () => {
    const r = await testConnection({ ...local, baseUrl: 'localhost' }, {})
    expect(r.steps).toHaveLength(1)
    expect(r.steps[0].ok).toBe(false)
  })
})
