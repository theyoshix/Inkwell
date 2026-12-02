import { describe, expect, it } from 'vitest'
import { toolsUnsupported, usesNativeTools } from './toolSupport'

describe('usesNativeTools', () => {
  it('uses tools for Anthropic and known cloud services, text for local servers', () => {
    expect(usesNativeTools({ kind: 'anthropic', baseUrl: 'https://api.anthropic.com' })).toBe(true)
    expect(usesNativeTools({ kind: 'openai-compatible', baseUrl: 'https://openrouter.ai/api/v1' })).toBe(true)
    expect(usesNativeTools({ kind: 'openai-compatible', baseUrl: 'https://api.openai.com/v1' })).toBe(true)
    expect(usesNativeTools({ kind: 'openai-compatible', baseUrl: 'http://localhost:1234/v1' })).toBe(false)
    expect(usesNativeTools({ kind: 'openai-compatible', baseUrl: 'not a url' })).toBe(false)
  })

  it("follows the writer's choice over the guess", () => {
    expect(usesNativeTools({ kind: 'openai-compatible', baseUrl: 'http://localhost:1234/v1', actions: 'tools' })).toBe(true)
    expect(usesNativeTools({ kind: 'anthropic', baseUrl: '', actions: 'text' })).toBe(false)
  })
})

describe('toolsUnsupported', () => {
  it('spots a server refusing tools, not other failures', () => {
    expect(toolsUnsupported(new Error('400 Bad Request: {"error": "model does not support tools"}'))).toBe(true)
    expect(toolsUnsupported(new Error('401 Unauthorized: invalid api key'))).toBe(false)
    expect(toolsUnsupported(new Error('Failed to fetch'))).toBe(false)
  })
})
