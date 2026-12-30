import { createAnthropicProvider } from './anthropic'
import { createOpenAICompatibleProvider } from './openaiCompatible'
import { gated } from './sendGate'
import type { ChatProvider, ProviderConfig, ProviderKind } from './types'

export type { ActionsMode, ChatMessage, ChatProvider, ProviderConfig, ProviderKind, ReplyEnd, ToolCall, ToolSpec } from './types'
export { toolsRefused, toolsUnsupported, usesNativeTools } from './toolSupport'
export { RanOut } from './thinking'
export { hostOf, isLocalServer, modelErrorText, SendHeld, setSendCheck, type PendingSend, type SendCheck } from './sendGate'

const factories: Record<ProviderKind, (config: ProviderConfig) => ChatProvider> = {
  'openai-compatible': createOpenAICompatibleProvider,
  anthropic: createAnthropicProvider,
}

/** Build the provider for a config's `kind`, behind the send gate (see sendGate.ts). */
export function createProvider(config: ProviderConfig): ChatProvider {
  return gated(factories[config.kind](config), config)
}

/** Presets shown in settings. Local first. */
export const PROVIDER_PRESETS: { label: string; config: ProviderConfig }[] = [
  { label: 'LM Studio (local)', config: { kind: 'openai-compatible', baseUrl: 'http://localhost:1234/v1', model: 'local-model' } },
  { label: 'Ollama (local)', config: { kind: 'openai-compatible', baseUrl: 'http://localhost:11434/v1', model: 'llama3.1' } },
  { label: 'KoboldCpp (local)', config: { kind: 'openai-compatible', baseUrl: 'http://localhost:5001/v1', model: 'koboldcpp' } },
  { label: 'OpenRouter', config: { kind: 'openai-compatible', baseUrl: 'https://openrouter.ai/api/v1', model: '' } },
  { label: 'Groq', config: { kind: 'openai-compatible', baseUrl: 'https://api.groq.com/openai/v1', model: 'llama-3.3-70b-versatile' } },
  { label: 'Anthropic', config: { kind: 'anthropic', baseUrl: 'https://api.anthropic.com', model: 'claude-sonnet-5-5' } },
]
