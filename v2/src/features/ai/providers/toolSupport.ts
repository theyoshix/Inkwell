/**
 * When to use the provider's own tool calling, and when the companion should
 * write her actions as a block of text instead (see features/ai/chatActions.ts).
 *
 * Cloud services trained for tool calling are more reliable with it; local
 * servers (LM Studio, Ollama, KoboldCpp…) depend on the model loaded, so they
 * get the text block, which nearly any model can write. The writer can choose
 * either in Settings → Model; both end in the same cards.
 */
import type { ProviderConfig } from './types'

/** OpenAI-compatible hosts whose models handle tool calls well. */
const TOOL_HOSTS = [
  'api.openai.com',
  'openrouter.ai',
  'api.groq.com',
  'api.mistral.ai',
  'api.together.xyz',
  'api.deepseek.com',
  'api.fireworks.ai',
  'api.x.ai',
  'generativelanguage.googleapis.com',
]

/** Whether requests to this provider offer the companion's actions as tools. */
export function usesNativeTools(config: Pick<ProviderConfig, 'kind' | 'baseUrl' | 'actions'>): boolean {
  if (config.actions === 'tools') return true
  if (config.actions === 'text') return false
  if (config.kind === 'anthropic') return true
  let host = ''
  try {
    host = new URL(config.baseUrl).hostname.toLowerCase()
  } catch {
    return false
  }
  return TOOL_HOSTS.some((h) => host === h || host.endsWith(`.${h}`))
}

/**
 * Whether a failed request looks like the server or model refusing tools
 * (so it's worth asking again with the actions as text).
 */
export function toolsUnsupported(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err)
  return /^(400|404|422|500)\b/.test(message) && /tool|function/i.test(message)
}
