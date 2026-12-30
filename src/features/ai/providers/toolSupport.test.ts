import { describe, expect, it } from 'vitest'
import { toolsRefused, toolsUnsupported, usesNativeTools } from './toolSupport'

describe('usesNativeTools', () => {
  it('uses tools wherever they haven’t been turned down', () => {
    const local = { baseUrl: 'http://localhost:1234/v1', model: 'a' }
    expect(usesNativeTools(local)).toBe(true)
    toolsRefused(local)
    expect(usesNativeTools(local)).toBe(false)
    expect(usesNativeTools({ ...local, model: 'b' })).toBe(true)
  })

  it("follows the writer's choice", () => {
    const refused = { baseUrl: 'http://localhost:11434/v1', model: 'a' }
    toolsRefused(refused)
    expect(usesNativeTools({ ...refused, actions: 'tools' })).toBe(true)
    expect(usesNativeTools({ baseUrl: 'https://api.openai.com/v1', model: 'a', actions: 'text' })).toBe(false)
  })
})

describe('toolsUnsupported', () => {
  it('spots a server refusing tools, not other failures', () => {
    expect(toolsUnsupported(new Error('400 Bad Request: {"error": "model does not support tools"}'))).toBe(true)
    expect(toolsUnsupported(new Error('401 Unauthorized: invalid api key'))).toBe(false)
    expect(toolsUnsupported(new Error('Failed to fetch'))).toBe(false)
  })
})
