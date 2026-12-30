/**
 * When to use the provider's own tool calling, and when the companion should
 * write her actions as a block of text instead (see features/ai/chatActions.ts).
 *
 * Tool calling is what models are trained for, and lets her see what came of
 * each thing she did, so it's used unless the writer says otherwise. A server
 * or model that turns tools down gets the text block, then and afterwards.
 */
import type { ProviderConfig } from './types'

/** Servers and models that turned tools down since the app opened. */
const refused = new Set<string>()
const keyOf = (config: Pick<ProviderConfig, 'baseUrl' | 'model'>) => `${config.baseUrl} ${config.model}`

/** Remember that this server or model turned tools down. */
export function toolsRefused(config: Pick<ProviderConfig, 'baseUrl' | 'model'>): void {
  refused.add(keyOf(config))
}

/** Whether requests to this provider offer the companion's actions as tools. */
export function usesNativeTools(config: Pick<ProviderConfig, 'baseUrl' | 'model' | 'actions'>): boolean {
  if (config.actions === 'tools') return true
  return config.actions !== 'text' && !refused.has(keyOf(config))
}

/**
 * Whether a failed request looks like the server or model refusing tools
 * (so it's worth asking again with the actions as text).
 */
export function toolsUnsupported(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err)
  return /^(400|404|422|500)\b/.test(message) && /tool|function/i.test(message)
}
