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
