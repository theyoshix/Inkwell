// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest'
import { getSecret } from '@/lib/platform/secrets'
import { apiKeySecretName, useAiStore } from './aiStore'

describe('API keys', () => {
  it('are named per server host', () => {
    expect(apiKeySecretName('https://api.anthropic.com')).toBe('api-key:api.anthropic.com')
    expect(apiKeySecretName('https://OpenRouter.ai/api/v1')).toBe('api-key:openrouter.ai')
    expect(apiKeySecretName('http://localhost:1234/v1')).toBe('api-key:localhost:1234')
  })

  it('are saved per host and come back when switching servers', async () => {
    vi.useFakeTimers()
    const { setProvider } = useAiStore.getState()

    setProvider({ kind: 'anthropic', baseUrl: 'https://api.anthropic.com' })
    await vi.runAllTimersAsync()
    setProvider({ apiKey: 'sk-ant' })
    await vi.runAllTimersAsync()
    expect(await getSecret('api-key:api.anthropic.com')).toBe('sk-ant')

    // Another server never inherits the previous key.
    setProvider({ kind: 'openai-compatible', baseUrl: 'https://openrouter.ai/api/v1' })
    await vi.runAllTimersAsync()
    expect(useAiStore.getState().provider.apiKey).toBeUndefined()

    setProvider({ kind: 'anthropic', baseUrl: 'https://api.anthropic.com' })
    await vi.runAllTimersAsync()
    expect(useAiStore.getState().provider.apiKey).toBe('sk-ant')

    // The key is never written to localStorage.
    expect(localStorage.getItem('inkwell:ai-provider')).not.toContain('sk-ant')
    vi.useRealTimers()
  })
})

describe('reachError', () => {
  it('says what went wrong in plain words, keeping the raw error apart', async () => {
    const { reachError } = await import('./aiStore')
    const lmStudio = new Error('400 Bad Request: {\n  "error": {\n    "message": "No models loaded. Please load a model in the developer page or use the \'lms load\' command.",\n    "type": "invalid_request_error"\n  }\n}')
    expect(reachError(lmStudio).message).toMatch(/^Your model server is running, but no model is loaded/)
    expect(reachError(lmStudio).detail).toContain('invalid_request_error')
    expect(reachError(new TypeError('Failed to fetch')).message).toMatch(/^I can't reach your model right now/)
    // The desktop app's HTTP plugin words it differently.
    expect(reachError(new Error('error sending request for url (http://localhost:1234/v1/chat/completions)')).message).toMatch(/^I can't reach your model right now/)
    expect(reachError(new Error('401 Unauthorized: {"error":"bad key"}')).message).toMatch(/API key/)
    expect(reachError(new Error('404 Not Found: {"error":{"message":"model \'qwen\' not found"}}')).message).toMatch(/doesn't know the model/)
    expect(reachError(new Error('429 Too Many Requests: ')).message).toMatch(/busy/)
    expect(reachError(new Error('500 Internal Server Error: oops')).message).toMatch(/ran into an error/)
    // Anything else: the server's own message, not its JSON.
    expect(reachError(new Error('400 Bad Request: {"error":{"message":"unknown setting"}}')).message).toBe('Something went wrong talking to your model: unknown setting')
    // As LM Studio says it, once the answer has begun.
    expect(reachError(new Error('request (13538 tokens) exceeds the available context size (8192 tokens), try increasing it')).message).toMatch(/more than your model can take in/)
  })
})
